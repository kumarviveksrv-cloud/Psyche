import { test } from "node:test";
import assert from "node:assert/strict";
import { score, buildReport, validate, publicDefinition, bandOf } from "../src/tools/survey/engine.js";
import { SURVEYS, checkAll } from "../src/tools/survey/registry.js";
import { harness } from "./helpers.js";

const fill = (def, fn) => Object.fromEntries(def.items.map((i) => [i.id, fn(i)]));

test("every definition is well formed", () => { assert.ok(checkAll()); });

for (const def of Object.values(SURVEYS)) {
  test(`${def.key}: scoring bounds, reverse items and bands`, () => {
    const max = def.scale?.max ?? 5, min = def.scale?.min ?? 1;
    const best = fill(def, (i) => (i.reverse ? min : max)), worst = fill(def, (i) => (i.reverse ? max : min));
    assert.equal(score(def, best).overall, 100);
    assert.equal(score(def, worst).overall, 0);
    const rep = buildReport(def, score(def, best));
    assert.equal(rep.band, "high"); assert.equal(rep.focus.length, 0);
    const low = buildReport(def, score(def, worst));
    assert.equal(low.band, "low"); assert.ok(low.focus.length >= 1 && low.focus.every((d) => d.actions.length));
  });
  test(`${def.key}: validation rejects bad answers`, () => {
    const good = fill(def, () => 3);
    assert.ok(validate(def, { answers: good }).value);
    assert.equal(validate(def, { answers: { ...good, [def.items[0].id]: 9 } }).error, "invalid_answers");
    assert.equal(validate(def, { answers: { ...good, [def.items[0].id]: 2.5 } }).error, "invalid_answers");
    assert.equal(validate(def, { answers: { ...good, bogus: 3 } }).error, "invalid_answers");
    const missing = { ...good }; delete missing[def.items[0].id];
    assert.equal(validate(def, { answers: missing }).error, "invalid_answers");
    assert.equal(validate(def, { answers: good, context: "<b>Team</b>  A" }).value.context, "b Team /b A");
  });
  test(`${def.key}: public definition hides scoring`, () => {
    const pub = JSON.stringify(publicDefinition(def));
    for (const k of ["reverse", "meaning", "actions", "bands", "lens", "levels"]) assert.ok(!pub.includes(`"${k}":`), k);
  });
}

test("every stored tool key is an existing Airtable option", () => {
  const options = ["mirror", "derailment", "psych_safety", "eq_profiler", "team_dynamics", "change_readiness", "growth_mindset", "coaching_readiness", "maturity", "bias_habits", "coaching_habits", "transfer_readiness", "business_alignment", "participant_readiness"];
  for (const d of Object.values(SURVEYS)) assert.ok(options.includes(d.store), d.key);
});

test("bands", () => { assert.equal(bandOf(49), "low"); assert.equal(bandOf(50), "mid"); assert.equal(bandOf(74), "mid"); assert.equal(bandOf(75), "high"); });

test("API: submit, latest, gating, limits", async () => {
  const { call, db } = harness();
  const def = SURVEYS["ld-maturity"];
  assert.equal((await call("GET", "/api/tools/survey/ld-maturity/questions")).status, 401);
  assert.equal((await call("GET", "/api/tools/survey/nope/questions", { user: "u1|essential" })).status, 404);
  const q = await (await call("GET", "/api/tools/survey/ld-maturity/questions", { user: "u1|essential" })).json();
  assert.equal(q.count, 20); assert.equal(q.groups.length, 5);
  assert.equal((await call("GET", "/api/tools/survey/ld-maturity/latest", { user: "u1|essential" })).status, 404);
  assert.equal((await call("POST", "/api/tools/survey/ld-maturity/submit", { user: "u1|essential", body: { answers: { s1: 3 } } })).status, 400);
  const r = await call("POST", "/api/tools/survey/ld-maturity/submit", { user: "u1|essential", body: { answers: fill(def, () => 4), context: "Acme L&D" } });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.report.dimensions.length, 5); assert.equal(j.context, "Acme L&D");
  const row = db.tables.Assessment_Results[0].fields;
  assert.equal(row.tool, "maturity"); assert.equal(row.clerk_user_id, "u1"); assert.equal(row.content_version, def.version);
  const l = await (await call("GET", "/api/tools/survey/ld-maturity/latest", { user: "u1|essential" })).json();
  assert.equal(l.report.overall, j.report.overall);
  assert.equal((await call("GET", "/api/tools/survey/ld-maturity/latest", { user: "u2|essential" })).status, 404); // scoped per user
  for (let i = 0; i < 19; i++) await call("POST", "/api/tools/survey/ld-maturity/submit", { user: "u1|essential", body: { answers: fill(def, () => 3) } });
  assert.equal((await call("POST", "/api/tools/survey/ld-maturity/submit", { user: "u1|essential", body: { answers: fill(def, () => 3) } })).status, 429);
});

test("growth-mindset: stated versus lived gap", () => {
  const def = SURVEYS["growth-mindset"];
  const a = Object.fromEntries(def.items.map((i) => [i.id, i.lens === "stated" ? 5 : i.reverse ? 5 : 1]));
  const sc = score(def, a);
  assert.equal(sc.dims.every((d) => d.stated === 100 && d.lived === 0 && d.gap === 100), true);
  assert.equal(sc.overall, 0);
  const rep = buildReport(def, sc);
  assert.equal(rep.gaps.length, 5); assert.equal(rep.gaps[0].gap, 100); assert.equal(rep.level.name, "Fixed in practice");
});

test("paid surveys are gated by plan", async () => {
  const { call } = harness();
  const r = await call("GET", "/api/tools/survey/psych-safety/questions", { user: "u1" });
  assert.equal(r.status, 403); const j = await r.json(); assert.equal(j.required, "essential"); assert.equal(j.name, "Psychological Safety Diagnostic");
  assert.equal((await call("GET", "/api/tools/survey/psych-safety/questions", { user: "u1|essential" })).status, 200);
  assert.equal((await call("GET", "/api/tools/survey/team-dynamics/questions", { user: "u1|essential" })).status, 403);
  assert.equal((await call("GET", "/api/tools/survey/team-dynamics/questions", { user: "u1|professional" })).status, 200);
});
