import { test } from "node:test";
import assert from "node:assert/strict";
import { MODULES } from "../src/tools/studio/modules.js";
import { overview, saveModule } from "../src/routes/studio.js";
import { harness } from "./helpers.js";

test("eight modules, each ends with a commitment prompt", () => {
  assert.equal(MODULES.length, 8);
  for (const m of MODULES) assert.equal(m.prompts.at(-1).key, "commit");
});
test("saving a module upserts one record and strips unexpected keys", async () => {
  const { db } = harness();
  const body = { answers: { a: "one", commit: "do it <b>", extra: "ignored" } };
  assert.equal((await saveModule({ db, userId: "u1", key: "m1", body })).status, 200);
  await saveModule({ db, userId: "u1", key: "m1", body: { answers: { commit: "second" } } });
  const o = await (await overview({ db, userId: "u1" })).json();
  assert.equal(o.progress.m1.answers.commit, "second");
  assert.equal(o.progress.m1.answers.extra, undefined);
  assert.equal((await db.list("Coaching_Progress", { where: { clerk_user_id: "u1" } })).length, 1);
  assert.equal((await saveModule({ db, userId: "u1", key: "m9", body })).status, 404);
  assert.equal((await saveModule({ db, userId: "u1", key: "m1", body: {} })).status, 400);
});
test("one person cannot see another's answers", async () => {
  const { db } = harness();
  await saveModule({ db, userId: "u1", key: "m2", body: { answers: { commit: "mine" } } });
  const o = await (await overview({ db, userId: "u2" })).json();
  assert.deepEqual(o.progress, {});
});
