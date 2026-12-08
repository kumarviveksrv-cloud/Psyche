import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/router.js";
import { erase } from "../src/routes/account.js";
import { fakeDb } from "./helpers.js";

const seed = async (db, u) => {
  await db.create("Users", { clerk_user_id: u, email: `${u}@x.com` });
  for (const t of ["Assessment_Results", "Calculator_Runs", "Action_Plans", "Scenario_Runs", "Coaching_Progress", "Downloads"]) await db.create(t, { clerk_user_id: u });
  await db.create("Johari_Invites", { owner_clerk_user_id: u, responder_email: "r@x.com", token_hash: "secret" });
  await db.create("Programs", { program_id: `p-${u}`, owner_clerk_user_id: u, type: "transferiq" });
  await db.create("Pulse_Invites", { owner_clerk_user_id: u, program_ref: `p-${u}`, responder_email: "m@x.com" });
  await db.create("TransferIQ_Pulses", { program_ref: `p-${u}`, mtrs_score: 80 });
  await db.create("Billing_Events", { clerk_user_id: u, amount: 99, payload_json: "{\"card\":1}" });
};
const count = (db) => Object.values(db.tables).reduce((n, rows) => n + rows.length, 0);

test("erase removes one user's rows everywhere, anonymises billing, leaves others untouched", async () => {
  const db = fakeDb(); await seed(db, "u1"); await seed(db, "u2");
  const r = await erase(db, "u1");
  assert.equal(r.complete, true);
  const mine = Object.entries(db.tables).flatMap(([t, rows]) => rows.filter((x) => JSON.stringify(x.fields).includes("u1") && t !== "Billing_Events"));
  assert.equal(mine.length, 0);
  assert.equal(db.tables.TransferIQ_Pulses.length, 1);
  assert.equal(db.tables.Pulse_Invites.length, 1);
  const bill = db.tables.Billing_Events.find((b) => b.fields.clerk_user_id === "erased");
  assert.equal(bill.fields.payload_json, ""); assert.equal(bill.fields.amount, 99);
  assert.equal(db.tables.Users.length, 1); assert.equal(db.tables.Users[0].fields.clerk_user_id, "u2");
});

test("erase is idempotent and handles more than 100 rows", async () => {
  const db = fakeDb(); await db.create("Users", { clerk_user_id: "u1" });
  for (let i = 0; i < 230; i++) await db.create("Calculator_Runs", { clerk_user_id: "u1" });
  assert.equal((await erase(db, "u1", 200)).complete, true);
  assert.equal(db.tables.Calculator_Runs.length, 0);
  assert.equal((await erase(db, "u1")).complete, true);
});

test("erase stops cleanly when out of budget and finishes on retry", async () => {
  const db = fakeDb(); await db.create("Users", { clerk_user_id: "u1" });
  for (let i = 0; i < 230; i++) await db.create("Calculator_Runs", { clerk_user_id: "u1" });
  const first = await erase(db, "u1", 16);
  assert.equal(first.complete, false);
  assert.equal(db.tables.Users.length, 1); // account row last
  let r; for (let i = 0; i < 20 && !(r = await erase(db, "u1", 16)).complete; i++);
  assert.equal(r.complete, true); assert.equal(db.tables.Users.length, 0);
});

const call = (db, method, body, deleteUser) => handle(new Request("https://psyche.test/api/me" + (method === "GET" ? "/export" : ""), { method, headers: { authorization: "Bearer u1" }, body: body === undefined ? undefined : JSON.stringify(body) }), {}, { verify: async () => ({ sub: "u1", metadata: {} }), db, mail: async () => {}, deleteUser });

test("export returns own data only and never token hashes", async () => {
  const db = fakeDb(); await seed(db, "u1"); await seed(db, "u2");
  const res = await call(db, "GET"); const d = await res.json();
  assert.match(res.headers.get("content-disposition"), /attachment/);
  assert.equal(d.tables.Calculator_Runs.length, 1);
  assert.ok(!JSON.stringify(d).includes("secret")); assert.ok(!JSON.stringify(d).includes("u2"));
});

test("delete needs the typed confirmation, then erases data and the sign-in", async () => {
  const db = fakeDb(); await seed(db, "u1"); const gone = [];
  assert.equal((await call(db, "DELETE", {}, async (_e, id) => gone.push(id))).status, 400);
  assert.equal(db.tables.Users.length, 1);
  const res = await call(db, "DELETE", { confirm: "DELETE" }, async (_e, id) => gone.push(id));
  assert.equal(res.status, 200); assert.deepEqual(gone, ["u1"]); assert.equal(db.tables.Users.length, 0);
});

test("a failed sign-in removal reports it after the data is already gone", async () => {
  const db = fakeDb(); await seed(db, "u1");
  const res = await call(db, "DELETE", { confirm: "DELETE" }, async () => { throw new Error("clerk_500"); });
  assert.equal(res.status, 502); assert.equal(db.tables.Users.length, 0);
});

test("delete requires login", async () => {
  const res = await handle(new Request("https://psyche.test/api/me", { method: "DELETE", body: "{}" }), {}, { verify: async () => null, db: fakeDb() });
  assert.equal(res.status, 401);
});
