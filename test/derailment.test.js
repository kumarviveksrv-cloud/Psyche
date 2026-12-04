import { test } from "node:test";
import assert from "node:assert";
import { QUESTIONS, ARCHETYPES } from "../src/tools/derailment/questions.js";
import { screener, followUps, score, band, buildReport } from "../src/tools/derailment/engine.js";

test("bank shape: 8 archetypes, 5 items each, 1 screener each, 1 reverse each", () => {
  assert.equal(QUESTIONS.length, 40);
  for (const a of ARCHETYPES) {
    const items = QUESTIONS.filter((x) => x.archetype === a);
    assert.equal(items.length, 5);
    assert.equal(items.filter((x) => x.stage === 1).length, 1);
    assert.equal(items.filter((x) => x.rev).length, 1);
  }
  assert.equal(screener().length, 8);
});

test("total adaptive length stays 20 and each sitting is under 15", () => {
  const answers = Object.fromEntries(screener().map((x) => [x.id, 3]));
  const f = followUps(answers);
  assert.equal(f.length, 12);
  assert.equal(screener().length + f.length, 20);
});

test("follow-ups target the top 3 screener archetypes", () => {
  const answers = Object.fromEntries(screener().map((x) => [x.id, 1]));
  answers.sp1 = 5; answers.cv1 = 5; answers.fm1 = 4;
  const set = new Set(followUps(answers).map((x) => x.archetype));
  assert.deepEqual([...set].sort(), ["credit_vampire", "fear_merchant", "spineless_protector"]);
});

test("reverse scoring and bands", () => {
  const sp = Object.fromEntries(QUESTIONS.filter((x) => x.archetype === "spineless_protector").map((x) => [x.id, x.rev ? 1 : 5]));
  assert.equal(score(sp).spineless_protector.score, 100);
  const low = Object.fromEntries(QUESTIONS.filter((x) => x.archetype === "spineless_protector").map((x) => [x.id, x.rev ? 5 : 1]));
  assert.equal(score(low).spineless_protector.score, 0);
  assert.equal(band(39), "low"); assert.equal(band(40), "moderate"); assert.equal(band(70), "high");
});

test("report uses content when ready and falls back for pending archetypes", () => {
  const ready = buildReport({ spineless_protector: { score: 80, band: "high", answered: 5 } });
  assert.equal(ready.contentReady, true);
  assert.ok(ready.sections.headline.length > 10);
  const pending = buildReport({ fear_merchant: { score: 80, band: "high", answered: 5 } });
  assert.equal(pending.contentReady, false);
  assert.equal(pending.sections, null);
});

test("no em dashes in shipped copy", async () => {
  const { CONTENT } = await import("../src/tools/derailment/content.js");
  assert.ok(!JSON.stringify(CONTENT).includes("—"));
});
