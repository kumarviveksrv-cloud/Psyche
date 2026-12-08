// Turns a verified gateway event into a plan change. Nothing here trusts the browser or the redirect after payment.
//
// Safety rules:
//  - Idempotent by event_id (Billing_Events): a gateway retry never grants twice.
//  - The access end date is computed once and stored on the event row BEFORE the Clerk write, so a retry after a
//    half-finished attempt reuses it instead of extending the plan a second time.
//  - Anything unexpected (unknown plan, wrong amount, downgrade attempt, partial refund, stacked refund) is parked as
//    ignored or needs_review and changes nothing. It is logged by ids only.
import { quote as priceOf, CYCLES, addMonths, upgradeCredit, rank, isoDate } from "./catalog.js";

const DONE = ["granted", "ignored", "needs_review", "refunded", "reverted"];
const isUser = (id) => typeof id === "string" && /^user_[A-Za-z0-9]+$/.test(id);

async function eventRow(db, ev, extra) {
  const found = (await db.list("Billing_Events", { where: { event_id: ev.eventId }, max: 1 }))[0];
  if (found) return found;
  return db.create("Billing_Events", {
    event_id: ev.eventId, provider: ev.provider, clerk_user_id: ev.userId || "", event_type: ev.rawType,
    ...(Number.isFinite(ev.amount) ? { amount: ev.amount / 100 } : {}), currency: ev.currency || "",
    payment_id: ev.paymentId || "", plan: ev.plan || "", cycle: ev.cycle || "", status: "received", payload_json: "{}", ...extra,
  });
}
const park = (db, row, status, reason) => db.update("Billing_Events", row.id, { status, payload_json: JSON.stringify({ reason }) }).then(() => {
  console.error("billing_event_parked", status, reason, row.fields?.event_id || "");
  return { ok: true, status, reason };
});

async function syncUserRow(db, userId, { plan, until, source }) {
  const u = (await db.list("Users", { where: { clerk_user_id: userId }, max: 1 }))[0];
  if (!u) return;
  await db.update("Users", u.id, { plan, plan_source: source, plan_renews_on: until ? isoDate(until) : null });
}

// ev: { provider, eventId, rawType, userId, plan, cycle, amount (paise/cents), currency, paymentId, checkAmount }
export async function grant(deps, ev) {
  const { db, getMeta, setMeta, now } = deps;
  const row = await eventRow(db, ev);
  if (DONE.includes(row.fields.status)) return { ok: true, duplicate: true, status: row.fields.status };

  const cur = ev.catalogCurrency || ev.currency; // Dodo may charge in a local currency; the catalog price list is USD
  const q = priceOf(ev.plan, ev.cycle, cur);
  if (!isUser(ev.userId)) return park(db, row, "ignored", "no_user");
  if (!q) return park(db, row, "ignored", "unknown_plan_or_cycle");
  if (ev.checkAmount && ev.amount !== q.amount) return park(db, row, "ignored", "amount_mismatch");

  let until = Number(row.fields.plan_until) || 0;
  if (!until) {
    const nowSec = Math.floor(now / 1000);
    const meta = await getMeta(ev.userId);
    const curUntil = Number(meta.plan_until) || 0;
    const paid = meta.plan && meta.plan !== "free";
    const active = paid && (curUntil === 0 || curUntil > nowSec);
    if (active && rank(meta.plan) > rank(ev.plan)) return park(db, row, "needs_review", "downgrade_while_active");
    if (active && curUntil === 0 && rank(meta.plan) === rank(ev.plan)) return park(db, row, "needs_review", "manual_plan_in_place");
    if (active && meta.plan === ev.plan) until = addMonths(curUntil, q.months);
    else if (active && curUntil > 0) until = addMonths(nowSec, q.months) + upgradeCredit(cur, meta.plan, ev.plan, curUntil - nowSec);
    else until = addMonths(nowSec, q.months);
    await db.update("Billing_Events", row.id, { plan_until: String(until), status: "granting", payload_json: JSON.stringify({ prev: { plan: paid ? meta.plan : "free", until: curUntil } }) });
  }
  await setMeta(ev.userId, { plan: ev.plan, plan_until: until });
  await syncUserRow(db, ev.userId, { plan: ev.plan, until, source: ev.provider });
  await db.update("Billing_Events", row.id, { status: "granted" });
  return { ok: true, status: "granted", plan: ev.plan, until };
}

// ev: { provider, eventId, rawType, paymentId, amount (refunded, paise/cents or undefined) }
export async function refund(deps, ev) {
  const { db, getMeta, setMeta, now } = deps;
  const row = await eventRow(db, ev);
  if (DONE.includes(row.fields.status)) return { ok: true, duplicate: true, status: row.fields.status };

  const rows = await db.list("Billing_Events", { where: { payment_id: ev.paymentId, provider: ev.provider }, max: 10 });
  const orig = rows.find((r) => r.fields.status === "granted");
  if (!orig) return park(db, row, "ignored", "no_granted_payment");
  const userId = orig.fields.clerk_user_id;
  await db.update("Billing_Events", row.id, { clerk_user_id: userId, plan: orig.fields.plan, cycle: orig.fields.cycle });

  const paid = Math.round(Number(orig.fields.amount) * 100);
  if (!Number.isFinite(ev.amount) || ev.amount < paid) return park(db, row, "needs_review", "partial_or_unknown_refund");

  const meta = await getMeta(userId);
  if (meta.plan !== orig.fields.plan || Number(meta.plan_until) !== Number(orig.fields.plan_until)) return park(db, row, "needs_review", "later_payments_stacked");

  let prev = {};
  try { prev = JSON.parse(orig.fields.payload_json || "{}").prev || {}; } catch { /* no snapshot: fall back to free */ }
  const nowSec = Math.floor(now / 1000);
  const keep = prev.plan && prev.plan !== "free" && (prev.until === 0 || prev.until > nowSec);
  await setMeta(userId, keep ? { plan: prev.plan, plan_until: prev.until || null } : { plan: "free", plan_until: null });
  await syncUserRow(db, userId, keep ? { plan: prev.plan, until: prev.until, source: ev.provider } : { plan: "free", until: 0, source: ev.provider });
  await db.update("Billing_Events", orig.id, { status: "refunded" });
  await db.update("Billing_Events", row.id, { status: "reverted" });
  return { ok: true, status: "reverted" };
}
