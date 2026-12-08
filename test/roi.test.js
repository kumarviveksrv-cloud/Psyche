import { test } from "node:test";
import assert from "node:assert";
import { validate, compute } from "../src/tools/roi/engine.js";

const base = () => ({
  mode: "phillips",
  program: { name: "Frontline coaching", participants: 20, currency: "INR" },
  costs: { design: 100000, delivery: 200000, materials: 20000, technology: 30000, facilities: 50000, evaluation: 20000, other: 0, participantHours: 16, hourlyCost: 500 },
  benefits: [{ name: "Fewer errors", annualUnits: 1000, unitValue: 2000, isolation: 50, confidence: 80 }, { name: "Less rework", annualUnits: 400, unitValue: 1500, isolation: 60, confidence: 70 }],
  intangibles: ["Better morale"],
});
const ok = (b) => { const v = validate(b); assert.ok(v.value, JSON.stringify(v)); return v.value; };

test("phillips: costs, adjusted benefits, net, BCR, ROI and payback follow the formulas", () => {
  const r = compute(ok(base()));
  assert.equal(r.costs.total, 100000 + 200000 + 20000 + 30000 + 50000 + 20000 + 20 * 16 * 500); // 580000
  assert.equal(r.costs.lines.find((l) => l.key === "participantTime").amount, 160000);
  assert.equal(r.benefits.lines[0].adjusted, 800000);
  assert.equal(r.benefits.lines[1].adjusted, 252000);
  assert.equal(r.benefits.totalAdjusted, 1052000);
  assert.equal(r.net, 1052000 - 580000);
  assert.equal(r.bcr, r2(1052000 / 580000));
  assert.equal(r.roiPct, r2(((1052000 - 580000) / 580000) * 100));
  assert.equal(r.paybackMonths, r2(580000 / (1052000 / 12)));
  assert.equal(r.breakEven.type, "cushion");
});
function r2(n) { return Math.round(n * 100) / 100; }

test("phillips: a loss reports a shortfall and a not-yet verdict; zero cost gives no ROI", () => {
  const b = base(); b.benefits = [{ name: "x", annualUnits: 10, unitValue: 100, isolation: 100, confidence: 100 }];
  const r = compute(ok(b));
  assert.ok(r.net < 0); assert.equal(r.breakEven.type, "shortfall"); assert.match(r.verdict, /Not yet/);
  const z = base(); z.costs = Object.fromEntries(Object.keys(z.costs).map((k) => [k, 0]));
  const rz = compute(ok(z));
  assert.equal(rz.roiPct, null); assert.equal(rz.bcr, null);
});

test("phillips: zero benefits gives no payback", () => {
  const b = base(); b.benefits = [{ name: "x", annualUnits: 0, unitValue: 100, isolation: 50, confidence: 50 }];
  const r = compute(ok(b));
  assert.equal(r.paybackMonths, null); assert.equal(r.breakEven, null);
});

test("validation rejects bad shapes, ranges, currencies, and drops unknown keys", () => {
  const bad = (mut) => { const b = base(); mut(b); assert.equal(validate(b).error, "invalid_input"); };
  bad((b) => { b.program.participants = 0; });
  bad((b) => { b.program.participants = 2.5; });
  bad((b) => { b.program.currency = "JPY"; });
  bad((b) => { b.costs.design = -1; });
  bad((b) => { b.costs.design = "100"; });
  bad((b) => { b.costs.delivery = Infinity; });
  bad((b) => { b.benefits = []; });
  bad((b) => { b.benefits = Array(6).fill(b.benefits[0]); });
  bad((b) => { b.benefits[0].isolation = 101; });
  bad((b) => { b.benefits[0].name = ""; });
  bad((b) => { b.mode = "other"; });
  assert.equal(validate(null).error, "invalid_input");
  const b = base(); b.evil = "x"; b.costs.evil = 1;
  const v = ok(b); assert.equal(v.evil, undefined); assert.equal(v.costs.evil, undefined);
});

test("text fields are cleaned of control characters and angle brackets", () => {
  const b = base(); b.program.name = "  <b>Prog</b>\n name ";
  assert.equal(ok(b).program.name, "bProg/b name");
});

const kp = () => ({
  mode: "kirkpatrick", program: { name: "Manager basics", participants: 30, currency: "USD" }, expectation: "Fewer escalations", investment: 5000,
  l1: { satisfaction: 4.5, relevance: 4 },
  l2: { pre: 50, post: 80, max: 100 },
  l3: [{ name: "Holds weekly 1:1s", applying: 60, target: 80 }, { name: "Gives feedback", applying: 90, target: 80 }],
  l4: [{ name: "Escalations per month", unit: "count", baseline: 40, target: 20, actual: 28 }],
});

test("kirkpatrick: levels, normalised gain, attainment and direction-aware progress", () => {
  const r = compute(ok(kp()));
  assert.equal(r.levels.l1.score, 85); assert.equal(r.levels.l1.status, "strong");
  assert.equal(r.levels.l2.gainPoints, 30); assert.equal(r.levels.l2.normalisedGain, 60); assert.equal(r.levels.l2.status, "adequate");
  assert.equal(r.levels.l3.behaviours[0].attainment, 75); assert.equal(r.levels.l3.behaviours[1].attainment, 100); assert.equal(r.levels.l3.attainment, 87.5);
  assert.equal(r.levels.l4.outcomes[0].progress, 60); // reducing 40 -> 28 against a 40 -> 20 target is 60 percent
  assert.equal(r.returnOnExpectations, "partly met");
});

test("kirkpatrick: reading points at the weakest link when results lag", () => {
  const a = kp(); a.l3 = [{ name: "x", applying: 10, target: 80 }]; assert.match(compute(ok(a)).reading, /not applying/);
  const b = kp(); b.l3 = [{ name: "x", applying: 80, target: 80 }]; b.l2 = { pre: 50, post: 55, max: 100 }; assert.match(compute(ok(b)).reading, /learning gain is low/);
  const c = kp(); c.l3 = [{ name: "x", applying: 80, target: 80 }]; c.l4[0].actual = 20; const rc = compute(ok(c)); assert.equal(rc.returnOnExpectations, "met");
});

test("kirkpatrick validation: scores within scale, baseline differs from target, pre and post within max", () => {
  const bad = (mut) => { const b = kp(); mut(b); assert.equal(validate(b).error, "invalid_input"); };
  bad((b) => { b.l1.satisfaction = 6; });
  bad((b) => { b.l2.post = 101; });
  bad((b) => { b.l3 = []; });
  bad((b) => { b.l4[0].target = b.l4[0].baseline; });
  bad((b) => { b.l3[0].target = 0; });
  bad((b) => { b.investment = -5; });
});
