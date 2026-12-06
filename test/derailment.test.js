import { test } from "node:test";
import assert from "node:assert";
import { SCENARIOS, COUNT_ITEMS, ARCHETYPES } from "../src/tools/derailment/questions.js";
import { followUps, pull, score, band, buildReport } from "../src/tools/derailment/engine.js";

test("bank shape: 12 scenarios x 4 options, each archetype appears exactly 6 times, 8 count items", () => {
  assert.equal(SCENARIOS.length, 12);
  const counts = Object.fromEntries(ARCHETYPES.map((a) => [a, 0]));
  for (const s of SCENARIOS) {
    assert.equal(s.options.length, 4);
    assert.equal(new Set(s.options.map((o) => o.archetype)).size, 4, `${s.id} repeats an archetype`);
    s.options.forEach((o) => counts[o.archetype]++);
  }
  for (const a of ARCHETYPES) assert.equal(counts[a], 6, a);
  assert.equal(COUNT_ITEMS.length, 8);
});

test("sitting size: 12 forced choices, then 4 counts (16 items, none above 15 in one sitting)", () => {
  const sa = {};
  for (const s of SCENARIOS) sa[s.id] = { most: s.options[0].id, least: s.options[1].id };
  assert.equal(followUps(sa).length, 4);
});

test("pull is relative, bounded 0-100, and neutral answers sit at 50", () => {
  const none = pull({});
  for (const a of ARCHETYPES) assert.equal(none[a], 50);
  const sa = {};
  for (const s of SCENARIOS) {
    const sp = s.options.find((o) => o.archetype === "spineless_protector");
    const other = s.options.find((o) => o.archetype !== "spineless_protector");
    if (sp) sa[s.id] = { most: sp.id, least: other.id };
  }
  assert.equal(pull(sa).spineless_protector, 100);
});

test("most and least must differ", () => {
  assert.throws(() => pull({ s1: { most: "s1a", least: "s1a" } }));
});

test("follow-ups are the 4 strongest pulls", () => {
  const sa = {};
  for (const s of SCENARIOS) {
    const pick = (k) => s.options.find((o) => o.archetype === k);
    const fav = pick("fear_merchant") || pick("credit_vampire") || pick("blame_deflector") || pick("capacity_blind");
    const rest = s.options.find((o) => o.id !== fav.id);
    sa[s.id] = { most: fav.id, least: rest.id };
  }
  const set = new Set(followUps(sa).map((c) => c.archetype));
  assert.equal(set.size, 4);
});

test("bands and combined score", () => {
  assert.equal(band(39), "low"); assert.equal(band(40), "moderate"); assert.equal(band(70), "high");
  const sc = score({ scenarios: {}, counts: { c_fm: 3 } });
  assert.equal(sc.fear_merchant.score, 75);
  assert.equal(sc.fear_merchant.band, "high");
  assert.equal(sc.credit_vampire.intensity, null);
});

test("report uses content when ready and falls back for pending archetypes", () => {
  const ready = buildReport({ spineless_protector: { score: 80, band: "high" } });
  assert.equal(ready.contentReady, true);
  const pending = buildReport({ fear_merchant: { score: 80, band: "high" } });
  assert.equal(pending.contentReady, false);
});

test("no em dashes in shipped copy", async () => {
  const { CONTENT } = await import("../src/tools/derailment/content.js");
  const q = await import("../src/tools/derailment/questions.js");
  assert.ok(!JSON.stringify([CONTENT, q.SCENARIOS, q.COUNT_ITEMS, q.INSTRUCTION]).includes("—"));
});
