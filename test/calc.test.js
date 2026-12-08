import { test } from "node:test";
import assert from "node:assert/strict";
import { CALCS } from "../src/tools/calc/registry.js";
import { validateForm } from "../src/lib/fields.js";
import { harness } from "./helpers.js";

const run = (key, body) => { const v = validateForm(CALCS[key].form, body); assert.ok(v.value, `${key} valid`); return CALCS[key].compute(v.value); };
const block = (o, type, title) => o.blocks.find((b) => b.type === type && (!title || b.title === title));

const TNA = { name: "Managers", headcount: 40, items: [
  { name: "Coaching", importance: 5, required: 4, current: 2, cause: "skill" },
  { name: "Reporting", importance: 4, required: 4, current: 1, cause: "tools" },
  { name: "Planning", importance: 3, required: 3, current: 3, cause: "skill" },
  { name: "Feedback", importance: 2, required: 4, current: 3, cause: "skill" }] };
const BUDGET = { budget: 500000, currency: "INR", programmes: [
  { name: "A", cost: 200000, participants: 50, impact: 4, alignment: 5 }, { name: "B", cost: 300000, participants: 20, impact: 3, alignment: 3 },
  { name: "C", cost: 150000, participants: 100, impact: 5, alignment: 4 }, { name: "Compliance", cost: 100000, participants: 200, impact: 1, alignment: 1, mandatory: true }] };

test("TNA ranks by gap x importance", () => {
  const t = block(run("tna", TNA), "table");
  assert.deepEqual(t.rows.map((r) => r[0]), ["Reporting", "Coaching", "Feedback", "Planning"]);
  assert.deepEqual(t.rows.map((r) => r[5].n), [12, 10, 2, 0]);
});
test("TNA: a tools cause is not a training need and no gap means no need", () => {
  const o = run("tna", TNA), t = block(o, "table");
  const by = Object.fromEntries(t.rows.map((r) => [r[0], r]));
  assert.match(by.Reporting[7], /Fix the tools/); assert.match(by.Planning[7], /No development need/);
  assert.equal(block(o, "headline").value, "2 of 3");
});

test("Budget: mandatory first, then the exact best combination", () => {
  const o = run("budget", BUDGET);
  const funded = block(o, "table", "Funded").rows.map((r) => r[0]);
  assert.deepEqual(funded.sort(), ["A", "C", "Compliance"].sort()); // 100k forced, 400k room: A+C=350k, value 1000+2000
  assert.equal(block(o, "facts").items[0].value.n, 450000);
  assert.equal(block(o, "table", "Deferred").rows[0][0], "B");
});
test("Budget: mandatory over budget is flagged, not hidden", () => {
  const o = run("budget", { budget: 50000, currency: "USD", programmes: [{ name: "Law", cost: 80000, participants: 10, impact: 1, alignment: 1, mandatory: true }, { name: "Opt", cost: 10000, participants: 5, impact: 5, alignment: 5 }] });
  assert.ok(block(o, "callout", undefined)); assert.match(o.blocks.find((b) => b.tone === "warn").text, /exceed|more than the budget/);
  assert.deepEqual(block(o, "table", "Funded").rows.map((r) => r[0]), ["Law"]);
});
test("Budget: exhaustive search beats greedy", () => {
  // Greedy by value density takes X (density 10) and then nothing fits; the best set is Y + Z.
  const o = run("budget", { budget: 100, currency: "USD", programmes: [{ name: "X", cost: 60, participants: 10, impact: 5, alignment: 4 }, { name: "Y", cost: 50, participants: 6, impact: 5, alignment: 4 }, { name: "Z", cost: 50, participants: 6, impact: 5, alignment: 4 }] });
  assert.deepEqual(block(o, "table", "Funded").rows.map((r) => r[0]).sort(), ["Y", "Z"]); // value 240 > 200
});

test("Program: hours, split and weeks always add up", () => {
  for (const weeks of [1, 2, 3, 4, 5, 8, 12, 26, 52]) {
    const o = run("program", { name: "P", participants: 10, weeks, hours: 2.5, level: "novice", delivery: "blended" });
    const phases = block(o, "table", "Weekly blueprint").rows;
    const covered = phases.reduce((s, r) => { const m = r[1].s ?? r[1]; const nums = (m.match(/\d+/g) || []).map(Number); return s + (nums.length === 2 ? nums[1] - nums[0] + 1 : 1); }, 0);
    assert.equal(covered, weeks, `weeks ${weeks}`);
    const mix = block(o, "table", "Learning mix").rows;
    assert.equal(mix.reduce((s, r) => s + r[1].n, 0), 100);
    assert.ok(Math.abs(mix.reduce((s, r) => s + r[2].n, 0) - weeks * 2.5) < 0.2);
  }
});

test("Content: ratios, complexity, buffer and calendar time", () => {
  const o = run("content", { name: "X", currency: "INR", rate: 1000, team: 2, productive: 30, buffer: 0, modules: [{ name: "W", format: "ilt", minutes: 60, complexity: "high" }] });
  const facts = block(o, "facts").items;
  // 1 finished hour x 43 x 1.3 = 55.9 likely hours
  assert.equal(block(o, "headline").value, "56 hours");
  assert.equal(facts[0].value.n, 55900); assert.equal(facts[2].value, "1 week");
  const b = run("content", { name: "X", currency: "INR", rate: 1000, team: 1, productive: 10, buffer: 100, modules: [{ name: "W", format: "ilt", minutes: 60 }] });
  assert.equal(block(b, "headline").value, "86 hours"); assert.equal(block(b, "facts").items[2].value, "9 weeks");
});

test("form validation rejects bad input and strips markup", () => {
  assert.equal(validateForm(CALCS.tna.form, { ...TNA, headcount: 0 }).error, "invalid_input");
  assert.equal(validateForm(CALCS.tna.form, { ...TNA, items: [] }).error, "invalid_input");
  assert.equal(validateForm(CALCS.tna.form, { ...TNA, items: [{ ...TNA.items[0], cause: "magic" }] }).error, "invalid_input");
  assert.equal(validateForm(CALCS.tna.form, { ...TNA, items: [{ ...TNA.items[0], importance: 9 }] }).error, "invalid_input");
  assert.equal(validateForm(CALCS.tna.form, { ...TNA, items: Array(13).fill(TNA.items[0]) }).error, "invalid_input");
  assert.equal(validateForm(CALCS.tna.form, { ...TNA, name: "<b>Hi</b>" }).value.name, "b Hi /b");
  assert.equal(validateForm(CALCS.budget.form, { ...BUDGET, budget: -5 }).error, "invalid_input");
  assert.equal(validateForm(CALCS.budget.form, { ...BUDGET, budget: "5" }).error, "invalid_input");
});

test("calc API: gating, calculate, save, list, get, scoping, limit", async () => {
  const { call, db } = harness();
  assert.equal((await call("POST", "/api/tools/calc/tna/calculate", { body: TNA })).status, 401);
  assert.equal((await call("GET", "/api/tools/calc/nope/info", { user: "u1|essential" })).status, 404);
  const info = await (await call("GET", "/api/tools/calc/tna/info", { user: "u1|essential" })).json(); assert.equal(info.form.sections.length, 2);
  assert.equal((await call("POST", "/api/tools/calc/tna/calculate", { user: "u1|essential", body: { ...TNA, headcount: -1 } })).status, 400);
  const c = await (await call("POST", "/api/tools/calc/tna/calculate", { user: "u1|essential", body: TNA })).json(); assert.ok(c.outputs.blocks.length);
  assert.equal(db.tables.Calculator_Runs, undefined); // calculate stores nothing
  const s = await (await call("POST", "/api/tools/calc/tna/runs", { user: "u1|essential", body: TNA })).json();
  assert.equal(db.tables.Calculator_Runs[0].fields.tool, "tna");
  const l = await (await call("GET", "/api/tools/calc/tna/runs", { user: "u1|essential" })).json(); assert.equal(l.runs[0].id, s.id); assert.equal(l.runs[0].name, "Managers");
  assert.equal((await call("GET", `/api/tools/calc/tna/runs/${s.id}`, { user: "u1|essential" })).status, 200);
  assert.equal((await call("GET", `/api/tools/calc/tna/runs/${s.id}`, { user: "u2|essential" })).status, 404);
  assert.equal((await call("GET", `/api/tools/calc/budget/runs/${s.id}`, { user: "u1|essential" })).status, 404); // other tool
  for (let i = 0; i < 49; i++) await call("POST", "/api/tools/calc/tna/runs", { user: "u1|essential", body: TNA });
  assert.equal((await call("POST", "/api/tools/calc/tna/runs", { user: "u1|essential", body: TNA })).status, 429);
});

test("Question library has a full bank and filters", async () => {
  const { COUNT } = await import("../src/tools/calc/library.js");
  assert.equal(COUNT, 96);
  assert.equal(block(run("question-library", { theme: "all", stage: "all" }), "table").rows.length, 96);
  assert.equal(block(run("question-library", { theme: "career", stage: "goal" }), "table").rows.length, 4);
});
test("One-to-one agenda minutes add up to the length", () => {
  for (const m of [30, 45, 60]) {
    const t = block(run("one-to-one", { name: "A", theme: "workload", minutes: m, first: true, topic: "" }), "table", "Agenda");
    const total = t.rows.reduce((s, r) => s + r[1].n, 0);
    assert.ok(Math.abs(total - m) <= 3, `${m} vs ${total}`);
  }
});
test("Coaching programme: session plan and hours", () => {
  const o = run("coaching-program", { name: "X", people: 10, sessions: 5, gap: 2, minutes: 60, currency: "INR", rate: 1000, themes: [{ theme: "0" }, { theme: "1" }] });
  assert.equal(block(o, "table", "Session plan").rows.length, 5);
  assert.match(block(o, "headline").value, /^50 hours$/);
  assert.match(block(o, "headline").text, /50,000|₹50,000/);
});
test("Leadership builder returns each type", () => {
  for (const type of ["ftm", "mdp", "ldp", "idp"]) {
    const o = run("lde-builder", { name: "P", type, people: 10, outcome: "", hours: 8 });
    assert.ok(block(o, "table") && block(o, "headline"), type);
  }
});

test("Heatmap: gaps by person and cluster, ranked", () => {
  const o = run("heatmap", { name: "T", req_self: 3, req_people: 4, req_comm: 3, req_think: 3, req_business: 3, req_collab: 3, req_change: 3, req_tech: 3, people: [
    { who: "A", cur_self: 3, cur_people: 2, cur_comm: 3, cur_think: 3, cur_business: 3, cur_collab: 3, cur_change: 3, cur_tech: 3 },
    { who: "B", cur_self: 5, cur_people: 3, cur_comm: 2, cur_think: 3, cur_business: 3, cur_collab: 3, cur_change: 3, cur_tech: 3 }] });
  const hm = block(o, "heatmap");
  assert.deepEqual(hm.rows.map((r) => r.values[1]), [2, 1]); // people cluster gaps
  assert.equal(hm.rows[1].values[0], 0); // above level means no gap
  assert.equal(block(o, "table").rows[0][0], "Leading people"); // largest average gap first
});
test("Tracker: change from start to latest, and divergence flagged", () => {
  const g = (o) => ({ goal: "G", self_s: 0, mgr_s: 0, coach_s: 0, self_w6: 0, mgr_w6: 0, coach_w6: 0, self_w12: 0, mgr_w12: 0, coach_w12: 0, ...o });
  const o = run("tracker", { name: "P", goals: [g({ self_s: 3, mgr_s: 3, self_w6: 6, mgr_w6: 2 }), g({ goal: "H", self_s: 4 })] });
  const t = block(o, "table");
  assert.equal(t.rows[0][4].n, 1); // 3 -> avg(6,2)=4
  assert.match(t.rows[0][5], /disagree/); assert.match(t.rows[1][5], /next checkpoint/);
  assert.ok(o.blocks.some((b) => b.type === "callout" && b.tone === "warn"));
});

test("Simulator: money and nine-box views follow the assumptions", () => {
  const base = { name: "S", target: "all", headcount: 750, participation: 100, cost: 1000, view: "both", uplift: 1, vpp: 5, attr: 0, attrCut: 0, replace: 0 };
  const o = run("simulator", base);
  const h1 = block(o, "headline");
  assert.match(h1.label, /Net value/);
  const rows = block(o, "table", "Where the value comes from (likely case)").rows;
  assert.equal(rows[2][1].n, -750000); // 750 people x 1000
  assert.ok(rows[0][1].n > 0 && rows[1][1].n === 0);
  const nb = o.blocks.find((b) => b.type === "table" && b.title === "Rating movement across the workforce");
  const sum = (i) => nb.rows.reduce((s, r) => s + r[i].n, 0);
  assert.equal(sum(2), 750); assert.equal(sum(3), 750); // nobody created or lost
  const highAfter = o.blocks.find((b) => b.type === "headline" && /High performers/.test(b.label)).value;
  assert.equal(highAfter, "285 to 573"); // 4s and 5s end at 5; every 3 becomes a 4
  assert.equal(run("simulator", { ...base, view: "money" }).blocks.some((b) => b.title === "Rating movement across the workforce"), false);
  assert.equal(run("simulator", { ...base, view: "nine" }).blocks.some((b) => b.title === "Where the value comes from (likely case)"), false);
});
test("Simulator: zero improvement gives zero rating movement and break-even above zero", () => {
  const o = run("simulator", { name: "S", target: "core", headcount: 750, participation: 40, cost: 1500, view: "both", uplift: 0, vpp: 4, attr: 15, attrCut: 10, replace: 50 });
  const nb = o.blocks.find((b) => b.type === "table" && b.title === "Rating movement across the workforce");
  assert.ok(nb.rows.every((r) => r[4].n === 0));
  assert.ok(parseFloat(block(o, "facts").items[3].value.replace(/[^0-9.]/g, "")) > 0);
});
