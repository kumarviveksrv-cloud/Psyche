import { json, readJson } from "../lib/http.js";
import { verifyDodo } from "../lib/svix.js";
import { verifyHmacHex } from "../lib/hmac.js";
import { CATALOG, CYCLES, SELLABLE, quote, rank } from "../billing/catalog.js";
import { createRazorpayLink, createDodoCheckout, razorpayReady, dodoReady, dodoPlanFor } from "../billing/gateways.js";
import { grant, refund } from "../billing/process.js";
import { TOOL_PLAN } from "../plans.js";

const MAX_BODY = 65536;
const countryOf = (request) => request.cf?.country || "";

// Public price list. INR is offered only to visitors in India; everyone else sees USD.
export function plans({ request, env }) {
  const inIndia = countryOf(request) === "IN";
  return json({
    currency: inIndia ? "INR" : "USD", inrAvailable: inIndia,
    cycles: Object.fromEntries(Object.entries(CYCLES).map(([k, v]) => [k, v.months])),
    plans: Object.fromEntries(SELLABLE.map((p) => [p, CATALOG[p]])),
    tools: TOOL_PLAN,
    open: { INR: razorpayReady(env), USD: dodoReady(env) },
  });
}

// body: { plan, cycle, currency? }. Price is looked up here. The person leaves for the gateway's own page to pay.
export async function checkout({ request, env, db, userId, plan: current, role, body, now, fetchImpl }) {
  if (role !== "hr" && role !== "coach") return json({ error: "role_required" }, 403);
  const inIndia = countryOf(request) === "IN";
  const currency = body?.currency === "INR" || body?.currency === "USD" ? body.currency : inIndia ? "INR" : "USD";
  if (currency === "INR" && !inIndia) return json({ error: "inr_unavailable" }, 400);
  const q = quote(body?.plan, body?.cycle, currency);
  if (!q) return json({ error: "invalid_request" }, 400);
  if (rank(current) > rank(q.plan)) return json({ error: "downgrade_not_allowed" }, 409);
  if (!(currency === "INR" ? razorpayReady(env) : dodoReady(env))) return json({ error: "payments_not_configured" }, 503);
  const email = (await db.list("Users", { where: { clerk_user_id: userId }, max: 1 }))[0]?.fields.email || "";
  try {
    const url = currency === "INR" ? await createRazorpayLink(env, { userId, email, quote: q, now }, fetchImpl) : await createDodoCheckout(env, { userId, email, quote: q }, fetchImpl);
    return json({ url, currency });
  } catch (e) {
    console.error("checkout_failed", e?.message);
    return json({ error: "gateway_unavailable" }, 502);
  }
}

async function readSigned(request) {
  const raw = await request.text();
  return raw.length > MAX_BODY ? null : raw;
}
const parse = (raw) => { try { return JSON.parse(raw); } catch { return null; } };

export async function razorpayWebhook({ request, env, deps }) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return json({ error: "not_configured" }, 503);
  const raw = await readSigned(request);
  if (raw === null) return json({ error: "too_large" }, 413);
  if (!(await verifyHmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw, request.headers.get("x-razorpay-signature")))) return json({ error: "invalid_signature" }, 400);
  const eventId = request.headers.get("x-razorpay-event-id");
  const body = parse(raw);
  if (!eventId || !body) return json({ error: "invalid_request" }, 400);

  if (body.event === "payment_link.paid") {
    const link = body.payload?.payment_link?.entity || {}, pay = body.payload?.payment?.entity || {};
    if (pay.status !== "captured") return json({ ok: true, ignored: true });
    const n = link.notes || {};
    return json(await grant(deps, { provider: "razorpay", eventId, rawType: body.event, userId: n.clerk_user_id, plan: n.plan, cycle: n.cycle, amount: pay.amount, currency: pay.currency, paymentId: pay.id, checkAmount: true }));
  }
  if (body.event === "refund.processed") {
    const r = body.payload?.refund?.entity || {};
    return json(await refund(deps, { provider: "razorpay", eventId, rawType: body.event, paymentId: r.payment_id, amount: r.amount, currency: r.currency }));
  }
  return json({ ok: true, ignored: true });
}

// Dodo: payload field names beyond type, data.payment_id and data.metadata are not fully documented, so everything is read
// defensively and anything that does not identify the user, plan and cycle is parked, never guessed.
export async function dodoWebhook({ request, env, deps }) {
  if (!env.DODO_WEBHOOK_SECRET) return json({ error: "not_configured" }, 503);
  const raw = await readSigned(request);
  if (raw === null) return json({ error: "too_large" }, 413);
  if (!(await verifyDodo(request, raw, env.DODO_WEBHOOK_SECRET, deps.now))) return json({ error: "invalid_signature" }, 400);
  const eventId = request.headers.get("webhook-id");
  const body = parse(raw);
  if (!eventId || !body) return json({ error: "invalid_request" }, 400);
  const d = body.data || {};

  if (body.type === "payment.succeeded") {
    const md = d.metadata || {};
    const mapped = dodoPlanFor(env, d.product_cart?.[0]?.product_id);
    const conflict = mapped && ((md.plan && md.plan !== mapped.plan) || (md.cycle && md.cycle !== mapped.cycle));
    const plan = conflict ? "" : mapped?.plan ?? md.plan, cycle = conflict ? "" : mapped?.cycle ?? md.cycle;
    return json(await grant(deps, { provider: "dodo", eventId, rawType: body.type, userId: md.clerk_user_id, plan, cycle, amount: Number(d.total_amount), currency: d.currency || "USD", catalogCurrency: "USD", paymentId: d.payment_id, checkAmount: false }));
  }
  if (body.type === "refund.succeeded" || (typeof body.type === "string" && body.type.startsWith("refund.") && d.status === "succeeded")) {
    return json(await refund(deps, { provider: "dodo", eventId, rawType: body.type, paymentId: d.payment_id, amount: Number(d.amount) }));
  }
  return json({ ok: true, ignored: true });
}
