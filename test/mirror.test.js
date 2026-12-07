import { test } from "node:test";
import assert from "node:assert";
import { DIMENSIONS } from "../src/tools/mirror/questions.js";
import { GAP_RULES, PHRASES, FRAGMENTS } from "../src/tools/mirror/content.js";
import { gaps, johari, hiddenSelf, blueprint, severity } from "../src/tools/mirror/engine.js";

const all = (v) => Object.fromEntries(DIMENSIONS.map((d) => [d.id, v]));

test("content covers every dimension in every table", () => {
  assert.equal(DIMENSIONS.length, 8);
  for (const d of DIMENSIONS) {
    assert.ok(GAP_RULES[d.id] && PHRASES[d.id] && FRAGMENTS[d.id], d.id);
    assert.ok(FRAGMENTS[d.id].consistent && FRAGMENTS[d.id].up.experiment && FRAGMENTS[d.id].down.experiment, d.id);
    for (const s of ["home", "work", "other"]) assert.ok(d.stems[s], `${d.id} ${s}`);
  }
});

test("severity thresholds", () => {
  assert.equal(severity(14), "none"); assert.equal(severity(15), "mild"); assert.equal(severity(29), "mild"); assert.equal(severity(30), "strong");
});

test("identical home and work gives all consistent gaps", () => {
  const g = gaps(all(3), all(3));
  assert.ok(g.every((x) => x.kind === "consistent" && x.severity === "none"));
});

test("gaps classify by dimension rule and sort by size", () => {
  const home = { ...all(3), voice: 5, composure: 5 };
  const work = { ...all(3), voice: 1, composure: 1 };
  const g = gaps(home, work);
  assert.equal(g[0].severity, "strong");
  const v = g.find((x) => x.id === "voice");
  assert.equal(v.direction, "down"); assert.equal(v.kind, "negative"); assert.ok(v.experiment);
});

test("johari needs 3 responders, then finds open and blind quadrants", () => {
  const work = all(3);
  assert.equal(johari(work, [all(3), all(3)]), null);
  const rows = johari(work, [all(5), all(5), all(5)].map((r) => ({ ...r, warmth: 3 })));
  assert.equal(rows.find((r) => r.id === "warmth").quadrant, "open");
  assert.equal(rows.find((r) => r.id === "voice").quadrant, "blind");
  assert.equal(rows.find((r) => r.id === "voice").othersPole, "high");
});

test("hidden self detected when home differs strongly and colleagues see the work version", () => {
  const home = { ...all(3), warmth: 5 };
  const work = { ...all(3), warmth: 3 };
  const rows = johari(work, [all(3), all(3), all(3)]);
  assert.deepEqual(hiddenSelf(home, work, rows).map((x) => x.id), ["warmth"]);
});

test("blueprint is exactly three sentences, no em dashes, and works without johari", () => {
  const home = { ...all(3), warmth: 5, voice: 4 };
  const work = { ...all(3), voice: 1, composure: 5, ownership: 5 };
  const bp = blueprint(home, work, null);
  assert.equal(bp.length, 3);
  assert.ok(bp.every((s) => s.endsWith(".") && !s.includes("—")));
  const bp2 = blueprint(home, work, johari(work, [all(5), all(5), all(5)]));
  assert.equal(bp2.length, 3);
});

test("no em dashes in any shipped Mirror copy", () => {
  assert.ok(!JSON.stringify([DIMENSIONS, FRAGMENTS, PHRASES]).includes("—"));
});

test("blueprint first sentence joins two strengths without a run of ands", () => {
  const home = all(3), work = { ...all(3), ownership: 5, structure: 5 };
  const bp = blueprint(home, work, null);
  assert.match(bp[0], /^At my best, I .+, and I .+\.$/);
});
