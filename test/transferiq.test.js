import { test } from "node:test";
import assert from "node:assert/strict";
import { indexOf, aggregate, ITEMS } from "../src/tools/transferiq/pulse.js";
import * as tiq from "../src/routes/transferiq.js";
import { fakeDb } from "./helpers.js";

const full = (role, v) => Object.fromEntries(ITEMS[role].map((i) => [i.id, v]));
const env = { APP_ORIGIN: "https://x.test" };
const setup = async () => {
  const db = fakeDb(), sent = [], mail = async (m) => { sent.push(...m); };
  const c = await (await tiq.createProgram({ db, userId: "u1", body: { name: "FTM cohort", endDate: "2026-11-01" } })).json();
  return { db, sent, mail, id: c.id };
};
const people = (n) => Array.from({ length: n }, (_, i) => ({ label: `P${i}`, participantEmail: `p${i}@a.com`, managerEmail: `m${i}@a.com` }));
const tokenOf = (m) => m.text.match(/pulse\/([A-Za-z0-9_-]{43})/)[1];

test("index: reverse items flip, bad answers are rejected", () => {
  assert.equal(indexOf("participant", { ...full("participant", 5), block: 1 }), 100);
  assert.equal(indexOf("participant", full("participant", 1)), 17); // only the reverse item scores high
  assert.equal(indexOf("participant", { use: 5 }), null);
  assert.equal(indexOf("manager", { ...full("manager", 3), seen: 9 }), null);
  assert.equal(indexOf("nobody", {}), null);
});
test("aggregate withholds groups under five", () => {
  const mk = (n) => Array.from({ length: n }, () => ({ role: "participant", checkpoint: "d30", score: 80, answers: full("participant", 4) }));
  assert.equal(aggregate(mk(4))[0].suppressed, true); assert.equal(aggregate(mk(4))[0].score, undefined);
  const g = aggregate(mk(5))[0]; assert.equal(g.score, 80); assert.equal(g.band, "Green");
});
test("send creates two invites per person and emails each once", async () => {
  const { db, sent, mail, id } = await setup();
  const r = await tiq.send({ db, mail, env, userId: "u1", id, body: { checkpoint: "d30", fromName: "Vivek", people: people(2) } });
  assert.equal(r.status, 201); assert.equal(sent.length, 4);
  const again = await tiq.send({ db, mail, env, userId: "u1", id, body: { checkpoint: "d30", fromName: "Vivek", people: people(1) } });
  assert.equal(again.status, 409);
  assert.equal((await tiq.send({ db, mail, env, userId: "u2", id, body: { checkpoint: "d30", fromName: "X", people: people(1) } })).status, 404);
  assert.equal((await tiq.send({ db, mail, env, userId: "u1", id, body: { checkpoint: "d99", fromName: "X", people: people(1) } })).status, 400);
});
test("a response stores no identity, works once, and shows only in a group of five", async () => {
  const { db, sent, mail, id } = await setup();
  await tiq.send({ db, mail, env, userId: "u1", id, body: { checkpoint: "d30", fromName: "V", people: people(5) } });
  const pt = sent.filter((m) => m.to.startsWith("p"));
  const info = await (await tiq.pulseInfo({ db, token: tokenOf(pt[0]) })).json();
  assert.equal(info.role, "participant"); assert.equal(info.items.length, 6);
  for (const m of pt.slice(0, 4)) assert.equal((await tiq.pulseSubmit({ db, token: tokenOf(m), body: { answers: full("participant", 4) } })).status, 200);
  assert.equal((await tiq.pulseSubmit({ db, token: tokenOf(pt[0]), body: { answers: full("participant", 4) } })).status, 410);
  let res = await (await tiq.results({ db, userId: "u1", id })).json();
  assert.equal(res.groups[0].suppressed, true);
  await tiq.pulseSubmit({ db, token: tokenOf(pt[4]), body: { answers: full("participant", 4) } });
  res = await (await tiq.results({ db, userId: "u1", id })).json();
  assert.equal(res.groups[0].n, 5); assert.ok(res.groups[0].score > 0);
  const rows = await db.list("TransferIQ_Pulses", {});
  for (const r of rows) assert.deepEqual(Object.keys(r.fields).sort(), ["answers_json", "checkpoint", "mtrs_score", "program_ref", "pulse_id", "respondent_role"]);
  assert.equal((await tiq.pulseInfo({ db, token: "x".repeat(43) })).status, 404);
  assert.equal((await tiq.results({ db, userId: "other", id })).status, 404);
});
