import { test } from "node:test";
import assert from "node:assert";
import { harness, allMirror, derailmentBody } from "./helpers.js";
import { hashToken } from "../src/lib/tokens.js";

const j = async (res) => ({ status: res.status, body: await res.json() });

test("health is public, everything else needs a valid login", async () => {
  const { call } = harness();
  assert.equal((await call("GET", "/api/health")).status, 200);
  assert.equal((await call("GET", "/api/tools/mirror/report")).status, 401);
  assert.equal((await call("POST", "/api/mirror/invites", { body: {} })).status, 401);
  assert.equal((await call("GET", "/api/nope", { user: "u1|essential" })).status, 404);
});

test("derailment questions never reveal which archetype an option belongs to", async () => {
  const { call } = harness();
  const text = JSON.stringify((await j(await call("GET", "/api/tools/derailment/questions", { user: "u1|essential" }))).body);
  for (const leak of ["archetype", "spineless", "credit_vampire", "fear_merchant", "transactional"]) assert.ok(!text.includes(leak), leak);
});

test("derailment submit rejects malformed sittings", async () => {
  const { call } = harness();
  const good = derailmentBody();
  const f = await j(await call("POST", "/api/tools/derailment/followups", { user: "u1|essential", body: { scenarios: good } }));
  assert.equal(f.status, 200); assert.equal(f.body.items.length, 4);
  const counts = Object.fromEntries(f.body.items.map((i) => [i.id, 1]));
  const bad = [
    { scenarios: good, counts: { ...counts, c_xx: 1 } },
    { scenarios: good, counts: { ...counts, [f.body.items[0].id]: 9 } },
    { scenarios: { ...good, s1: { most: "s1a", least: "s1a" } }, counts },
    { scenarios: { ...good, s1: { most: "zzz", least: "s1a" } }, counts },
    { scenarios: { s1: good.s1 }, counts },
    { scenarios: good },
  ];
  for (const b of bad) assert.equal((await call("POST", "/api/tools/derailment/submit", { user: "u1|essential", body: b })).status, 400);
});

test("derailment submit saves a result and latest returns it, only for the owner", async () => {
  const { call, db } = harness();
  const good = derailmentBody();
  const f = await j(await call("POST", "/api/tools/derailment/followups", { user: "u1|essential", body: { scenarios: good } }));
  const counts = Object.fromEntries(f.body.items.map((i) => [i.id, 2]));
  const r = await j(await call("POST", "/api/tools/derailment/submit", { user: "u1|essential", body: { scenarios: good, counts } }));
  assert.equal(r.status, 200); assert.ok(r.body.report.primary.name);
  assert.equal(db.tables.Assessment_Results.length, 1);
  assert.equal(db.tables.Assessment_Results[0].fields.clerk_user_id, "u1");
  assert.equal((await j(await call("GET", "/api/tools/derailment/latest", { user: "u1|essential" }))).status, 200);
  assert.equal((await j(await call("GET", "/api/tools/derailment/latest", { user: "u2|essential" }))).status, 404);
});

test("mirror sessions validate, upsert, and the report unlocks after both", async () => {
  const { call, db } = harness();
  assert.equal((await call("POST", "/api/tools/mirror/session/1", { user: "u1|essential", body: { answers: { voice: 9 } } })).status, 400);
  assert.equal((await call("POST", "/api/tools/mirror/session/3", { user: "u1|essential", body: { answers: allMirror(3) } })).status, 404);
  let rep = await j(await call("GET", "/api/tools/mirror/report", { user: "u1|essential" }));
  assert.deepEqual(rep.body, { status: "incomplete", done: { 1: false, 2: false } });
  await call("POST", "/api/tools/mirror/session/1", { user: "u1|essential", body: { answers: allMirror(2) } });
  await call("POST", "/api/tools/mirror/session/1", { user: "u1|essential", body: { answers: allMirror(4) } }); // retake updates, not duplicates
  assert.equal(db.tables.Assessment_Results.length, 1);
  await call("POST", "/api/tools/mirror/session/2", { user: "u1|essential", body: { answers: allMirror(3) } });
  rep = await j(await call("GET", "/api/tools/mirror/report", { user: "u1|essential" }));
  assert.equal(rep.body.status, "ready"); assert.equal(rep.body.dimensions.length, 8); assert.equal(rep.body.johari, null); assert.equal(rep.body.blueprint.length, 3);
  assert.equal(rep.body.johariProgress.needed, 3);
});

async function readyOwner(h, user = "owner") {
  await h.call("POST", "/api/tools/mirror/session/1", { user, body: { answers: allMirror(3) } });
  await h.call("POST", "/api/tools/mirror/session/2", { user, body: { answers: allMirror(3) } });
}
const emails = (n, p = "p") => Array.from({ length: n }, (_, i) => `${p}${i}@acme.com`);
const tokenOf = (msg) => msg.text.match(/respond\/([A-Za-z0-9_-]{43})/)[1];

test("invites need the work session, 3 to 5 valid unique emails, and a name", async () => {
  const h = harness();
  assert.equal((await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "Asha", emails: emails(3) } })).status, 409);
  await readyOwner(h);
  for (const body of [{ fromName: "Asha", emails: emails(2) }, { fromName: "Asha", emails: emails(6) }, { fromName: "", emails: emails(3) }, { fromName: "Asha", emails: ["a@b.com", "a@b.com", "c@d.com"] }, { fromName: "Asha", emails: ["bad", "c@d.com", "e@f.com"] }])
    assert.equal((await h.call("POST", "/api/mirror/invites", { user: "owner", body })).status, 400, JSON.stringify(body));
  assert.equal(h.sent.length, 0);
});

test("invite flow: hashed tokens, masked emails, 3 responses unlock Johari, tokens are single use", async () => {
  const h = harness(); await readyOwner(h);
  const r = await j(await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "Asha Rao", emails: emails(3) } }));
  assert.equal(r.status, 201); assert.equal(h.sent.length, 3);
  assert.ok(!/p\d@acme\.com/.test(JSON.stringify(r.body)), "response must not expose full emails");
  const tokens = h.sent.map(tokenOf);
  const rows = h.db.tables.Johari_Invites;
  assert.equal(rows.length, 3);
  for (let i = 0; i < 3; i++) {
    assert.equal(rows[i].fields.token_hash, await hashToken(tokens[i]));
    assert.ok(!JSON.stringify(rows[i].fields).includes(tokens[i]), "raw token must not be stored");
  }
  assert.match(h.sent[0].subject, /Asha Rao/); assert.ok(!h.sent[0].text.includes("—"));

  const info = await j(await h.call("GET", `/api/respond/${tokens[0]}`));
  assert.equal(info.status, 200); assert.equal(info.body.fromName, "Asha Rao"); assert.equal(info.body.dimensions.length, 8);
  assert.equal(rows[0].fields.status, "opened");

  assert.equal((await h.call("POST", `/api/respond/${tokens[0]}`, { body: { answers: { voice: 7 } } })).status, 400);
  for (let i = 0; i < 2; i++) {
    assert.equal((await h.call("POST", `/api/respond/${tokens[i]}`, { body: { answers: allMirror(5) } })).status, 200);
    assert.equal((await h.call("POST", `/api/respond/${tokens[i]}`, { body: { answers: allMirror(1) } })).status, 410); // single use
  }
  let rep = await j(await h.call("GET", "/api/tools/mirror/report", { user: "owner" }));
  assert.equal(rep.body.johari, null); assert.equal(rep.body.johariProgress.completed, 2);
  await h.call("POST", `/api/respond/${tokens[2]}`, { body: { answers: allMirror(5) } });
  rep = await j(await h.call("GET", "/api/tools/mirror/report", { user: "owner" }));
  assert.equal(rep.body.johari.length, 8);
  assert.ok(!JSON.stringify(rep.body).includes("acme.com") && !JSON.stringify(rep.body).includes("token"));
  const list = await j(await h.call("GET", "/api/mirror/invites", { user: "owner" }));
  assert.equal(list.body.completed, 3); assert.ok(list.body.invites.every((i) => /^[a-z]\*\*\*@acme\.com$/.test(i.email)));
  assert.equal((await j(await h.call("GET", "/api/mirror/invites", { user: "other" }))).body.invites.length, 0);
});

test("responder routes: malformed, unknown and expired tokens all fail without detail", async () => {
  const h = harness(); await readyOwner(h);
  await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "Asha", emails: emails(3) } });
  const t = tokenOf(h.sent[0]);
  assert.equal((await h.call("GET", "/api/respond/short")).status, 404);
  assert.equal((await h.call("GET", `/api/respond/${"A".repeat(43)}`)).status, 404);
  h.db.tables.Johari_Invites[0].fields.expires_on = "2020-01-01";
  assert.equal((await h.call("GET", `/api/respond/${t}`)).status, 410);
  assert.equal((await h.call("POST", `/api/respond/${t}`, { body: { answers: allMirror(3) } })).status, 410);
});

test("invite limits: no repeats, 10 per 30 days, and a failed email send leaves no live link", async () => {
  const h = harness(); await readyOwner(h);
  assert.equal((await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "A", emails: emails(3) } })).status, 201);
  assert.equal((await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "A", emails: ["p0@acme.com", "x@y.com", "z@y.com"] } })).status, 409);
  assert.equal((await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "A", emails: emails(5, "q") } })).status, 201);
  assert.equal((await h.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "A", emails: emails(3, "r") } })).status, 429);
  const h2 = harness(); await readyOwner(h2); harness.failMail = true;
  const bad = await h2.call("POST", "/api/mirror/invites", { user: "owner", body: { fromName: "A", emails: emails(3) } });
  harness.failMail = false;
  assert.equal(bad.status, 502);
  assert.ok(h2.db.tables.Johari_Invites.every((r) => r.fields.status === "expired"));
});

test("server errors never leak details", async () => {
  const h = harness();
  h.db.list = async () => { throw new Error("airtable_500 secret-detail"); };
  const res = await j(await h.call("GET", "/api/tools/derailment/latest", { user: "u1|essential" }));
  assert.equal(res.status, 500); assert.deepEqual(res.body, { error: "server_error" });
});

test("plan gating: free gets Mirror, Derailment needs Essential, plan comes from the token only", async () => {
  const { call } = harness();
  assert.equal((await call("GET", "/api/tools/mirror/questions?session=1", { user: "free1" })).status, 200);
  const d = await j(await call("GET", "/api/tools/derailment/questions", { user: "free1" }));
  assert.equal(d.status, 403); assert.deepEqual(d.body, { error: "upgrade_required", required: "essential" });
  assert.equal((await call("POST", "/api/tools/derailment/submit", { user: "free1", body: { plan: "essential" } })).status, 403);
  for (const p of ["essential", "professional", "team"]) assert.equal((await call("GET", "/api/tools/derailment/questions", { user: `x|${p}` })).status, 200);
});

// ROI calculator routes

const roiInput = () => ({
  mode: "phillips", program: { name: "Coaching", participants: 10, currency: "INR" },
  costs: { design: 1000, delivery: 2000, materials: 0, technology: 0, facilities: 0, evaluation: 0, other: 0, participantHours: 2, hourlyCost: 100 },
  benefits: [{ name: "Fewer errors", annualUnits: 100, unitValue: 100, isolation: 50, confidence: 80 }], intangibles: [],
});

test("roi: essential users can calculate, nothing is stored, bad input is a 400", async () => {
  const { call, db } = harness();
  const r = await call("POST", "/api/tools/roi/calculate", { user: "u1|essential", body: roiInput() });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.outputs.costs.total, 5000); assert.equal(j.outputs.benefits.totalAdjusted, 4000);
  assert.equal(db.tables.Calculator_Runs, undefined);
  assert.equal((await call("POST", "/api/tools/roi/calculate", { user: "u1|essential", body: { mode: "phillips" } })).status, 400);
  assert.equal((await call("POST", "/api/tools/roi/calculate", { body: roiInput() })).status, 401);
});

test("roi: save recomputes server-side, lists newest first, and runs are private to their owner", async () => {
  const { call, db } = harness();
  const s = await call("POST", "/api/tools/roi/runs", { user: "u1|essential", body: roiInput() });
  assert.equal(s.status, 200);
  const { id } = await s.json();
  assert.equal(JSON.parse(db.tables.Calculator_Runs[0].fields.outputs_json).costs.total, 5000);
  assert.equal(db.tables.Calculator_Runs[0].fields.tool, "roi");
  const l = await (await call("GET", "/api/tools/roi/runs", { user: "u1|essential" })).json();
  assert.equal(l.runs.length, 1); assert.equal(l.runs[0].name, "Coaching"); assert.equal(l.runs[0].id, id);
  const g = await (await call("GET", `/api/tools/roi/runs/${id}`, { user: "u1|essential" })).json();
  assert.equal(g.inputs.program.name, "Coaching"); assert.equal(g.outputs.net, -1000);
  assert.equal((await call("GET", `/api/tools/roi/runs/${id}`, { user: "u2|essential" })).status, 404);
  assert.equal((await (await call("GET", "/api/tools/roi/runs", { user: "u2|essential" })).json()).runs.length, 0);
  assert.equal((await call("GET", "/api/tools/roi/runs/not-a-uuid", { user: "u1|essential" })).status, 404);
});

test("roi: saved runs are capped at 50 per user", async () => {
  const { call, db } = harness();
  for (let i = 0; i < 50; i++) db.tables.Calculator_Runs = [...(db.tables.Calculator_Runs || []), { id: `r${i}`, fields: { clerk_user_id: "u1", tool: "roi", run_id: `x${i}` } }];
  assert.equal((await call("POST", "/api/tools/roi/runs", { user: "u1|essential", body: roiInput() })).status, 429);
});
