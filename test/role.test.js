import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/router.js";
import { effectivePlan } from "../src/plans.js";
import { fakeDb } from "./helpers.js";

const verify = async (req) => { const a = (req.headers.get("authorization") || "").replace("Bearer ", ""); if (!a) return null; const [sub, plan, role] = a.split("|"); return { sub, metadata: { ...(plan ? { plan } : {}), ...(role ? { role } : {}) } }; };
const call = (method, path, token, body, setMetadata) => handle(new Request(`https://psyche.test${path}`, { method, headers: { authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) }), {}, { verify, db: fakeDb(), mail: async () => {}, setMetadata });

test("effectivePlan: only 'other' is capped to free", () => {
  assert.equal(effectivePlan("professional", "other"), "free");
  assert.equal(effectivePlan("professional", "hr"), "professional");
  assert.equal(effectivePlan("professional", "coach"), "professional");
  assert.equal(effectivePlan("professional", null), "professional");
  assert.equal(effectivePlan(undefined, "hr"), "free");
});
test("/api/me reports role, null until chosen, and ignores unknown values", async () => {
  assert.equal((await (await call("GET", "/api/me", "u1|free")).json()).role, null);
  assert.equal((await (await call("GET", "/api/me", "u1|free|hr")).json()).role, "hr");
  assert.equal((await (await call("GET", "/api/me", "u1|free|admin")).json()).role, null);
});
test("a user who chose 'other' cannot use paid tools even on a paid plan", async () => {
  const res = await call("GET", "/api/tools/studio", "u1|professional|other");
  assert.equal(res.status, 403);
  assert.equal((await (await call("GET", "/api/me", "u1|professional|other")).json()).plan, "free");
  assert.notEqual((await call("GET", "/api/tools/studio", "u1|professional|hr")).status, 403);
});
test("choosing a role validates input and writes it to Clerk metadata", async () => {
  const seen = [];
  const ok = await call("PUT", "/api/me/role", "u1|free", { role: "coach" }, async (_e, id, patch) => seen.push([id, patch]));
  assert.equal(ok.status, 200); assert.deepEqual(seen, [["u1", { role: "coach" }]]);
  assert.equal((await call("PUT", "/api/me/role", "u1|free", { role: "admin" }, async () => {})).status, 400);
  assert.equal((await call("PUT", "/api/me/role", "u1|free", {}, async () => {})).status, 400);
  assert.equal((await call("PUT", "/api/me/role", "u1|free", { role: "hr" }, async () => { throw new Error("clerk_500"); })).status, 502);
  assert.equal((await handle(new Request("https://psyche.test/api/me/role", { method: "PUT", body: "{}" }), {}, { verify, db: fakeDb() })).status, 401);
});
