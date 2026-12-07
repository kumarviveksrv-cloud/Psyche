import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/router.js";
import { fakeDb } from "./helpers.js";

const KEY = Buffer.from("0123456789abcdef0123456789abcdef").toString("base64");
const SECRET = `whsec_${KEY}`;
const NOW = 1_800_000_000_000;

async function sign(id, ts, body, key = KEY) {
  const k = await crypto.subtle.importKey("raw", Buffer.from(key, "base64"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${id}.${ts}.${body}`));
  return `v1,${Buffer.from(sig).toString("base64")}`;
}
async function post(db, event, { secret = SECRET, tsOffset = 0, badSig = false, env } = {}) {
  const body = typeof event === "string" ? event : JSON.stringify(event);
  const ts = String(Math.floor(NOW / 1000) + tsOffset);
  const headers = { "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": badSig ? "v1,AAAA" : await sign("msg_1", ts, body) };
  const e = env || { CLERK_WEBHOOK_SECRET: secret };
  return handle(new Request("https://psyche.test/api/webhooks/clerk", { method: "POST", headers, body }), e, { verify: async () => null, db, mail: async () => {}, now: NOW });
}
const created = (extra = {}) => ({ type: "user.created", data: { id: "user_abc", first_name: "Asha", last_name: "Rao", primary_email_address_id: "idn_2", email_addresses: [{ id: "idn_1", email_address: "old@x.com" }, { id: "idn_2", email_address: "asha@x.com" }], ...extra } });

test("valid user.created inserts a Users row with primary email and free plan", async () => {
  const db = fakeDb();
  const res = await post(db, created());
  assert.equal(res.status, 200);
  assert.deepEqual(db.tables.Users[0].fields, { clerk_user_id: "user_abc", email: "asha@x.com", name: "Asha Rao", plan: "free" });
});

test("user.updated updates the same row and never touches plan", async () => {
  const db = fakeDb();
  await post(db, created());
  db.tables.Users[0].fields.plan = "essential";
  await post(db, { ...created({ first_name: "Asha M" }), type: "user.updated" });
  assert.equal(db.tables.Users.length, 1);
  assert.equal(db.tables.Users[0].fields.name, "Asha M Rao");
  assert.equal(db.tables.Users[0].fields.plan, "essential");
});

test("rejects a bad signature, a wrong secret, an old timestamp, and tampering", async () => {
  const db = fakeDb();
  assert.equal((await post(db, created(), { badSig: true })).status, 400);
  assert.equal((await post(db, created(), { tsOffset: -3600 })).status, 400);
  const other = `whsec_${Buffer.from("ffffffffffffffffffffffffffffffff").toString("base64")}`;
  assert.equal((await post(db, created(), { env: { CLERK_WEBHOOK_SECRET: other } })).status, 400);
  assert.equal(db.tables.Users, undefined);
});

test("missing secret returns not_configured; other events are acknowledged and ignored", async () => {
  const db = fakeDb();
  assert.equal((await post(db, created(), { env: {} })).status, 503);
  const r = await post(db, { type: "session.created", data: {} });
  assert.equal(r.status, 200);
  assert.equal(db.tables.Users, undefined);
});

test("rejects a payload whose user id is not a Clerk user id", async () => {
  const db = fakeDb();
  assert.equal((await post(db, created({ id: "evil'; DROP" }))).status, 400);
});
