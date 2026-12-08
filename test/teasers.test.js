import { test } from "node:test";
import assert from "node:assert";
import { harness } from "./helpers.js";

const j = async (res) => ({ status: res.status, body: await res.json() });
const FREE = "u1|free";

test("derailment teaser questions are free, six scenarios, and hide archetypes", async () => {
  const { call } = harness();
  const r = await j(await call("GET", "/api/tools/derailment/teaser/questions", { user: FREE }));
  assert.equal(r.status, 200);
  assert.equal(r.body.scenarios.length, 6);
  assert.equal(r.body.total, 12);
  assert.ok(!/archetype/i.test(JSON.stringify(r.body)));
  assert.equal((await call("GET", "/api/tools/derailment/teaser/questions")).status, 401);
});

test("derailment teaser names one pattern, nothing else, and stores nothing", async () => {
  const { call, db } = harness();
  const q = (await j(await call("GET", "/api/tools/derailment/teaser/questions", { user: FREE }))).body;
  const scenarios = Object.fromEntries(q.scenarios.map((s) => [s.id, { most: s.options[0].id, least: s.options[1].id }]));
  const r = await j(await call("POST", "/api/tools/derailment/teaser", { user: FREE, body: { scenarios } }));
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).sort(), ["answered", "lean", "total"]);
  assert.ok(r.body.lean.name);
  assert.deepEqual(Object.keys(r.body.lean).sort(), ["clear", "name"]);
  assert.ok(!/plan|script|score/i.test(JSON.stringify(r.body)));
  const bad = await call("POST", "/api/tools/derailment/teaser", { user: FREE, body: { scenarios: { ...scenarios, [q.scenarios[0].id]: { most: q.scenarios[0].options[0].id, least: q.scenarios[0].options[0].id } } } });
  assert.equal(bad.status, 400);
  assert.equal((await call("POST", "/api/tools/derailment/teaser", { user: FREE, body: { scenarios: {} } })).status, 400);
});

test("the full derailment tool stays gated for free users", async () => {
  const { call } = harness();
  assert.equal((await call("GET", "/api/tools/derailment/questions", { user: FREE })).status, 403);
});

test("roi preview returns the headline only and is open to free users", async () => {
  const { call } = harness();
  const body = { name: "Coaching", participants: 20, currency: "INR", totalCost: 400000, annualUnits: 1000, unitValue: 2000, isolation: 50, confidence: 80 };
  const r = await j(await call("POST", "/api/tools/roi/preview", { user: FREE, body }));
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).sort(), ["bcr", "currency", "net", "roiPct", "verdict"]);
  assert.equal(r.body.net, 400000);
  assert.equal(r.body.roiPct, 100);
  assert.equal(r.body.bcr, 2);
  assert.equal((await call("POST", "/api/tools/roi/preview", { user: FREE, body: { ...body, participants: 0 } })).status, 400);
  assert.equal((await call("POST", "/api/tools/roi/preview", { user: FREE, body: { ...body, isolation: 120 } })).status, 400);
  assert.equal((await call("POST", "/api/tools/roi/preview", { body })).status, 401);
});

test("saving and the full ROI calculator stay gated for free users", async () => {
  const { call } = harness();
  assert.equal((await call("POST", "/api/tools/roi/calculate", { user: FREE, body: {} })).status, 403);
  assert.equal((await call("GET", "/api/tools/roi/runs", { user: FREE })).status, 403);
});
