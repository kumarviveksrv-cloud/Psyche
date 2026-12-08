import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/router.js";
import { fakeDb } from "./helpers.js";
import { quote, addMonths, upgradeCredit, isoDate } from "../src/billing/catalog.js";
import { effectivePlan } from "../src/plans.js";
import { sendRenewalReminders } from "../src/billing/reminders.js";

const NOW = Date.UTC(2026, 11, 8, 12) ; // 8 Dec 2026
const NOW_S = Math.floor(NOW / 1000);
const RZP_SECRET = "rzp_whsec_test";
const DODO_KEY = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64");
const ENV = {
  APP_ORIGIN: "https://psyche.test", RAZORPAY_KEY_ID: "rzp_test_id", RAZORPAY_KEY_SECRET: "rzp_test_secret", RAZORPAY_WEBHOOK_SECRET: RZP_SECRET,
  DODO_API_KEY: "dodo_key", DODO_WEBHOOK_SECRET: `whsec_${DODO_KEY}`, DODO_ENV: "test",
  DODO_PRODUCTS: JSON.stringify({ "essential:annual": "pdt_ea", "professional:annual": "pdt_pa", "essential:quarterly": "pdt_eq" }),
};

function rig({ meta = {}, failSetOnce = false } = {}) {
  const db = fakeDb();
  const clerk = { meta: { ...meta }, sets: [] };
  let failed = false;
  const deps = {
    db, now: NOW, verify: async (req) => { const a = req.headers.get("authorization") || ""; if (!a.startsWith("Bearer ")) return null; const [sub, plan, role, until] = a.slice(7).split("|"); return { sub, metadata: { ...(plan ? { plan } : {}), ...(role ? { role } : {}), ...(until ? { plan_until: until } : {}) } }; },
    mail: async () => {},
    getMetadata: async () => ({ ...clerk.meta }),
    setMetadata: async (_env, _id, patch) => {
      if (failSetOnce && !failed) { failed = true; throw new Error("clerk_500"); }
      clerk.sets.push(patch);
      for (const [k, v] of Object.entries(patch)) { if (v === null) delete clerk.meta[k]; else clerk.meta[k] = v; }
    },
  };
  db.tables.Users = [{ id: "recU", fields: { clerk_user_id: "user_a", email: "a@x.com", plan: "free" } }];
  return { db, clerk, deps, req: (method, path, { user, body, headers, country, env = ENV, fetchImpl } = {}) => {
    const r = new Request(`https://psyche.test${path}`, { method, headers: { ...(user ? { authorization: `Bearer ${user}` } : {}), ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    if (country) Object.defineProperty(r, "cf", { value: { country } });
    return handle(r, env, { ...deps, fetchImpl });
  } };
}

const hex = async (secret, body) => { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body))).toString("hex"); };
const rzpPaid = (o = {}) => ({ event: "payment_link.paid", payload: { payment_link: { entity: { notes: { clerk_user_id: "user_a", plan: "essential", cycle: "annual", ...o.notes } } }, payment: { entity: { id: "pay_1", status: "captured", amount: 249900, currency: "INR", ...o.pay } } } });
async function rzp(r, body, { id = "evt_1", secret = RZP_SECRET, sig } = {}) {
  const raw = JSON.stringify(body);
  return r.req("POST", "/api/webhooks/razorpay", { body: raw, headers: { "x-razorpay-signature": sig ?? (await hex(secret, raw)), "x-razorpay-event-id": id } });
}
async function dodoSig(id, ts, body) { const k = await crypto.subtle.importKey("raw", Buffer.from(DODO_KEY, "base64"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return `v1,${Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${ts}.${body}`))).toString("base64")}`; }
async function dodo(r, event, { id = "msg_1", bad = false } = {}) {
  const raw = JSON.stringify(event), ts = String(NOW_S);
  return r.req("POST", "/api/webhooks/dodo", { body: raw, headers: { "webhook-id": id, "webhook-timestamp": ts, "webhook-signature": bad ? "v1,AAAA" : await dodoSig(id, ts, raw) } });
}
const dodoPaid = (o = {}) => ({ type: "payment.succeeded", data: { payment_id: "pay_d1", total_amount: 5900, currency: "USD", product_cart: [{ product_id: "pdt_ea", quantity: 1 }], metadata: { clerk_user_id: "user_a", ...o.md }, ...o.data } });

test("catalog: locked prices, no professional quarterly, server-side amounts in paise and cents", () => {
  assert.equal(quote("essential", "annual", "INR").amount, 249900);
  assert.equal(quote("professional", "half_yearly", "USD").amount, 8900);
  assert.equal(quote("essential", "quarterly", "USD").amount, 2100);
  assert.equal(quote("professional", "quarterly", "INR"), null);
  assert.equal(quote("team", "annual", "INR"), null);
  assert.equal(quote("essential", "__proto__", "INR"), null);
});
test("addMonths clamps to month end and upgrade credit never exceeds time left", () => {
  assert.equal(isoDate(addMonths(Date.UTC(2026, 7, 31) / 1000, 6)), "2027-02-28");
  assert.equal(isoDate(addMonths(Date.UTC(2026, 11, 8) / 1000, 12)), "2027-12-08");
  assert.equal(upgradeCredit("INR", "essential", "professional", 100 * 86400), Math.floor(100 * 86400 * 2499 / 6999));
  assert.equal(upgradeCredit("INR", "essential", "professional", -5), 0);
});
test("a paid plan ends at plan_until; no end date means a manual grant that does not expire", () => {
  assert.equal(effectivePlan("essential", "hr", String(NOW_S + 100), NOW), "essential");
  assert.equal(effectivePlan("essential", "hr", String(NOW_S - 1), NOW), "free");
  assert.equal(effectivePlan("essential", "hr", null, NOW), "essential");
  assert.equal(effectivePlan("professional", "other", String(NOW_S + 100), NOW), "free");
});

test("/api/me reports an expired plan as free and a live one with its end date", async () => {
  const r = rig();
  const live = await (await r.req("GET", "/api/me", { user: `user_a|essential|hr|${NOW_S + 5000}` })).json();
  assert.deepEqual([live.plan, live.planUntil], ["essential", NOW_S + 5000]);
  const gone = await (await r.req("GET", "/api/me", { user: `user_a|essential|hr|${NOW_S - 5}` })).json();
  assert.deepEqual([gone.plan, gone.planUntil], ["free", null]);
});

test("razorpay: bad or missing signature is rejected and nothing changes", async () => {
  const r = rig();
  assert.equal((await rzp(r, rzpPaid(), { sig: "0".repeat(64) })).status, 400);
  assert.equal((await rzp(r, rzpPaid(), { secret: "wrong" })).status, 400);
  assert.equal((await r.req("POST", "/api/webhooks/razorpay", { body: "{}", env: { ...ENV, RAZORPAY_WEBHOOK_SECRET: "" } })).status, 503);
  assert.equal(r.clerk.sets.length, 0);
  assert.equal(r.db.tables.Billing_Events, undefined);
});
test("razorpay: a verified payment grants the plan for the paid period and records the event", async () => {
  const r = rig();
  const res = await rzp(r, rzpPaid());
  assert.equal(res.status, 200);
  assert.deepEqual(r.clerk.sets, [{ plan: "essential", plan_until: addMonths(NOW_S, 12) }]);
  assert.equal(r.db.tables.Users[0].fields.plan, "essential");
  assert.equal(r.db.tables.Users[0].fields.plan_renews_on, "2027-12-08");
  const ev = r.db.tables.Billing_Events[0].fields;
  assert.deepEqual([ev.status, ev.provider, ev.amount, ev.currency, ev.payment_id], ["granted", "razorpay", 2499, "INR", "pay_1"]);
});
test("razorpay: a replayed event is acknowledged and never grants twice", async () => {
  const r = rig();
  await rzp(r, rzpPaid());
  const again = await rzp(r, rzpPaid());
  assert.equal(again.status, 200);
  assert.equal(r.clerk.sets.length, 1);
  assert.equal(r.db.tables.Billing_Events.length, 1);
});
test("razorpay: an amount that does not match the plan is parked, not granted", async () => {
  const r = rig();
  await rzp(r, rzpPaid({ pay: { amount: 100 } }));
  assert.equal(r.clerk.sets.length, 0);
  assert.equal(r.db.tables.Billing_Events[0].fields.status, "ignored");
});
test("razorpay: uncaptured payments, unknown plans and missing users change nothing", async () => {
  const r = rig();
  await rzp(r, rzpPaid({ pay: { status: "authorized" } }), { id: "e1" });
  await rzp(r, rzpPaid({ notes: { plan: "team" } }), { id: "e2" });
  await rzp(r, rzpPaid({ notes: { clerk_user_id: "nobody" } }), { id: "e3" });
  assert.equal(r.clerk.sets.length, 0);
  assert.deepEqual(r.db.tables.Billing_Events.map((e) => e.fields.status), ["ignored", "ignored"]);
});
test("razorpay: renewing the same plan adds time after the current end date", async () => {
  const current = NOW_S + 10 * 86400;
  const r = rig({ meta: { plan: "essential", plan_until: current } });
  await rzp(r, rzpPaid());
  assert.equal(r.clerk.sets[0].plan_until, addMonths(current, 12));
});
test("razorpay: upgrading converts the unused time into credit on the higher plan", async () => {
  const current = NOW_S + 100 * 86400;
  const r = rig({ meta: { plan: "essential", plan_until: current } });
  await rzp(r, rzpPaid({ notes: { plan: "professional" }, pay: { amount: 699900 } }));
  assert.equal(r.clerk.sets[0].plan, "professional");
  assert.equal(r.clerk.sets[0].plan_until, addMonths(NOW_S, 12) + upgradeCredit("INR", "essential", "professional", 100 * 86400));
});
test("razorpay: paying for a lower plan while a higher one is active is parked for review", async () => {
  const r = rig({ meta: { plan: "professional", plan_until: NOW_S + 86400 * 50 } });
  await rzp(r, rzpPaid());
  assert.equal(r.clerk.sets.length, 0);
  assert.equal(r.db.tables.Billing_Events[0].fields.status, "needs_review");
});
test("razorpay: a plan granted by hand is never overwritten by a same-tier purchase", async () => {
  const r = rig({ meta: { plan: "essential" } });
  await rzp(r, rzpPaid());
  assert.equal(r.clerk.sets.length, 0);
  assert.equal(r.db.tables.Billing_Events[0].fields.status, "needs_review");
});
test("razorpay: if the Clerk write fails the gateway is told to retry, and the retry reuses the same end date", async () => {
  const r = rig({ failSetOnce: true });
  assert.equal((await rzp(r, rzpPaid())).status, 500);
  assert.equal(r.clerk.sets.length, 0);
  const stored = Number(r.db.tables.Billing_Events[0].fields.plan_until);
  assert.ok(stored > NOW_S);
  r.deps.now = NOW + 3 * 86400_000; // the retry arrives days later
  assert.equal((await rzp(r, rzpPaid())).status, 200);
  assert.equal(r.clerk.sets[0].plan_until, stored);
  assert.equal(r.db.tables.Billing_Events[0].fields.status, "granted");
});

const rzpRefund = (amount = 249900) => ({ event: "refund.processed", payload: { refund: { entity: { id: "rfnd_1", payment_id: "pay_1", amount, currency: "INR" } } } });
test("refund: a full refund restores the plan the person had before the payment", async () => {
  const r = rig();
  await rzp(r, rzpPaid());
  assert.equal((await rzp(r, rzpRefund(), { id: "evt_r" })).status, 200);
  assert.deepEqual(r.clerk.meta, { plan: "free" });
  assert.equal(r.db.tables.Users[0].fields.plan, "free");
  assert.deepEqual(r.db.tables.Billing_Events.map((e) => e.fields.status), ["refunded", "reverted"]);
});
test("refund: refunding an upgrade puts the earlier plan and its end date back", async () => {
  const until = NOW_S + 100 * 86400;
  const r = rig({ meta: { plan: "essential", plan_until: until } });
  await rzp(r, rzpPaid({ notes: { plan: "professional" }, pay: { amount: 699900 } }));
  await rzp(r, rzpRefund(699900), { id: "evt_r" });
  assert.deepEqual(r.clerk.meta, { plan: "essential", plan_until: until });
});
test("refund: partial refunds, unknown payments and stacked payments are parked, never silently reverted", async () => {
  const r = rig();
  await rzp(r, rzpPaid());
  await rzp(r, rzpRefund(1000), { id: "r1" });
  await rzp(r, { ...rzpRefund(), payload: { refund: { entity: { id: "x", payment_id: "pay_unknown", amount: 249900 } } } }, { id: "r2" });
  assert.equal(r.clerk.meta.plan, "essential");
  r.clerk.meta.plan_until += 86400; // a later payment moved the end date
  await rzp(r, rzpRefund(), { id: "r3" });
  assert.equal(r.clerk.meta.plan, "essential");
  assert.deepEqual(r.db.tables.Billing_Events.slice(1).map((e) => e.fields.status), ["needs_review", "ignored", "needs_review"]);
});

test("dodo: signature is required", async () => {
  const r = rig();
  assert.equal((await dodo(r, dodoPaid(), { bad: true })).status, 400);
  assert.equal(r.clerk.sets.length, 0);
});
test("dodo: a succeeded payment grants the plan its product stands for, whatever the metadata says about price", async () => {
  const r = rig();
  assert.equal((await dodo(r, dodoPaid())).status, 200);
  assert.deepEqual(r.clerk.sets, [{ plan: "essential", plan_until: addMonths(NOW_S, 12) }]);
  assert.equal((await dodo(r, dodoPaid())).status, 200);
  assert.equal(r.clerk.sets.length, 1);
});
test("dodo: metadata that contradicts the product, or a payment with no plan, is parked", async () => {
  const r = rig();
  await dodo(r, dodoPaid({ md: { plan: "professional", cycle: "annual" } }), { id: "d1" });
  await dodo(r, { type: "payment.succeeded", data: { payment_id: "p", metadata: { clerk_user_id: "user_a" } } }, { id: "d2" });
  assert.equal(r.clerk.sets.length, 0);
  assert.deepEqual(r.db.tables.Billing_Events.map((e) => e.fields.status), ["ignored", "ignored"]);
});
test("dodo: a refund without a confirmed amount is parked for review", async () => {
  const r = rig();
  await dodo(r, dodoPaid());
  await dodo(r, { type: "refund.succeeded", data: { payment_id: "pay_d1" } }, { id: "msg_r" });
  assert.equal(r.clerk.meta.plan, "essential");
  assert.equal(r.db.tables.Billing_Events[1].fields.status, "needs_review");
});

const okFetch = (url) => async (u, init) => { okFetch.calls.push({ u, init: { ...init, body: JSON.parse(init.body) } }); return new Response(JSON.stringify({ short_url: url, checkout_url: url }), { status: 200 }); };
okFetch.calls = [];
test("checkout: needs sign-in, a professional role, and a sellable plan", async () => {
  const r = rig();
  assert.equal((await r.req("POST", "/api/billing/checkout", { body: {} })).status, 401);
  assert.equal((await r.req("POST", "/api/billing/checkout", { user: "user_a|free|other", body: { plan: "essential", cycle: "annual" } })).status, 403);
  assert.equal((await r.req("POST", "/api/billing/checkout", { user: "user_a|free|hr", country: "IN", body: { plan: "professional", cycle: "quarterly" } })).status, 400);
});
test("checkout in India: the price comes from the server, with the person recorded in the link", async () => {
  okFetch.calls.length = 0;
  const r = rig();
  const res = await r.req("POST", "/api/billing/checkout", { user: "user_a|free|hr", country: "IN", body: { plan: "essential", cycle: "annual", amount: 1 }, fetchImpl: okFetch("https://rzp.io/i/x") });
  assert.deepEqual(await res.json(), { url: "https://rzp.io/i/x", currency: "INR" });
  const sent = okFetch.calls[0];
  assert.equal(sent.u, "https://api.razorpay.com/v1/payment_links");
  assert.equal(sent.init.body.amount, 249900);
  assert.deepEqual(sent.init.body.notes, { clerk_user_id: "user_a", plan: "essential", cycle: "annual" });
  assert.equal(sent.init.body.customer.email, "a@x.com");
  assert.ok(sent.init.headers.authorization.startsWith("Basic "));
});
test("checkout outside India uses Dodo in test mode and cannot pick rupees", async () => {
  okFetch.calls.length = 0;
  const r = rig();
  assert.equal((await r.req("POST", "/api/billing/checkout", { user: "user_a|free|hr", country: "US", body: { plan: "essential", cycle: "annual", currency: "INR" } })).status, 400);
  const res = await r.req("POST", "/api/billing/checkout", { user: "user_a|free|hr", country: "US", body: { plan: "professional", cycle: "annual" }, fetchImpl: okFetch("https://checkout.dodo/x") });
  assert.deepEqual(await res.json(), { url: "https://checkout.dodo/x", currency: "USD" });
  const sent = okFetch.calls[0];
  assert.equal(sent.u, "https://test.dodopayments.com/checkouts");
  assert.deepEqual(sent.init.body.product_cart, [{ product_id: "pdt_pa", quantity: 1 }]);
  assert.equal(sent.init.body.metadata.clerk_user_id, "user_a");
});
test("checkout refuses a downgrade, reports missing configuration, and survives a gateway failure", async () => {
  const r = rig();
  assert.equal((await r.req("POST", "/api/billing/checkout", { user: `user_a|professional|hr|${NOW_S + 9999}`, country: "IN", body: { plan: "essential", cycle: "annual" } })).status, 409);
  assert.equal((await r.req("POST", "/api/billing/checkout", { user: "user_a|free|hr", country: "IN", body: { plan: "essential", cycle: "annual" }, env: { ...ENV, RAZORPAY_KEY_SECRET: "" } })).status, 503);
  assert.equal((await r.req("POST", "/api/billing/checkout", { user: "user_a|free|hr", country: "IN", body: { plan: "essential", cycle: "annual" }, fetchImpl: async () => new Response("no", { status: 500 }) })).status, 502);
});
test("an expired professional can renew or buy a lower plan, because the plan has lapsed", async () => {
  const r = rig();
  const res = await r.req("POST", "/api/billing/checkout", { user: `user_a|professional|hr|${NOW_S - 10}`, country: "IN", body: { plan: "essential", cycle: "annual" }, fetchImpl: okFetch("https://rzp.io/i/y") });
  assert.equal(res.status, 200);
});
test("the public price list shows rupees only to visitors in India", async () => {
  const r = rig();
  const india = await (await r.req("GET", "/api/billing/plans", { country: "IN" })).json();
  const abroad = await (await r.req("GET", "/api/billing/plans", { country: "DE" })).json();
  assert.deepEqual([india.currency, india.inrAvailable, abroad.currency, abroad.inrAvailable], ["INR", true, "USD", false]);
  assert.equal(india.plans.essential.annual.INR, 2499);
  assert.deepEqual(india.open, { INR: true, USD: true });
});

test("renewal reminders go out once per period, only to paid plans ending in about 30 days", async () => {
  const db = fakeDb(), sent = [];
  const end = isoDate(NOW_S + 30 * 86400);
  db.tables.Users = [
    { id: "a", fields: { clerk_user_id: "u1", email: "a@x.com", plan: "essential", plan_renews_on: end } },
    { id: "b", fields: { clerk_user_id: "u2", email: "b@x.com", plan: "free", plan_renews_on: end } },
    { id: "c", fields: { clerk_user_id: "u3", email: "c@x.com", plan: "professional", plan_renews_on: end, renewal_reminded_for: end } },
    { id: "d", fields: { clerk_user_id: "u4", email: "d@x.com", plan: "professional", plan_renews_on: isoDate(NOW_S + 90 * 86400) } },
  ];
  const run = () => sendRenewalReminders({ db, mail: async (m) => sent.push(...m), now: NOW, origin: "https://psyche.test" });
  assert.deepEqual(await run(), { sent: 1 });
  assert.equal(sent[0].to, "a@x.com");
  assert.match(sent[0].text, new RegExp(end));
  assert.match(sent[0].text, /Nothing is charged automatically/);
  assert.deepEqual(await run(), { sent: 0 });
});

test("the free plan holds only the Mirror quick scan: paid tools answer upgrade_required", async () => {
  const r = rig();
  for (const path of ["/api/tools/calc/tna/info", "/api/tools/survey/ld-maturity/questions", "/api/tools/roi/runs", "/api/tools/derailment/questions", "/api/tools/survey/eq-profile/questions"]) {
    const res = await r.req("GET", path, { user: "user_a|free|hr" });
    assert.equal(res.status, 403, path);
    assert.equal((await res.json()).required, "essential", path);
  }
  assert.equal((await r.req("GET", "/api/tools/mirror/report", { user: "user_a|free|hr" })).status, 200);
  assert.equal((await r.req("GET", "/api/tools/survey/eq-profile/questions", { user: "user_a|essential|hr" })).status, 200);
  assert.equal((await r.req("GET", "/api/tools/survey/team-dynamics/questions", { user: "user_a|essential|hr" })).status, 403);
});
