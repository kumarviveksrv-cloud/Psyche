import { test } from "node:test";
import assert from "node:assert";
import { purgeInviteEmails } from "../src/lib/purge.js";
import { fakeDb } from "./helpers.js";

const NOW = Date.parse("2026-12-10T00:00:00Z");

test("removes emails from invites expired more than 30 days ago, and nothing else", async () => {
  const db = fakeDb();
  const old = await db.create("Johari_Invites", { responder_email: "a@x.com", expires_on: "2026-11-01", status: "completed", owner_clerk_user_id: "u1" });
  const edge = await db.create("Johari_Invites", { responder_email: "b@x.com", expires_on: "2026-11-10", status: "sent" });
  const live = await db.create("Johari_Invites", { responder_email: "c@x.com", expires_on: "2026-12-20", status: "sent" });
  const pulse = await db.create("Pulse_Invites", { responder_email: "d@x.com", expires_on: "2026-10-01", status: "expired" });
  const already = await db.create("Pulse_Invites", { responder_email: "", expires_on: "2026-09-01", status: "completed" });
  const r = await purgeInviteEmails({ db, now: NOW });
  assert.deepEqual(r, { Johari_Invites: 1, Pulse_Invites: 1 });
  const f = (t, id) => db.tables[t].find((x) => x.id === id).fields;
  assert.equal(f("Johari_Invites", old.id).responder_email, "");
  assert.equal(f("Johari_Invites", old.id).status, "completed");
  assert.equal(f("Johari_Invites", old.id).owner_clerk_user_id, "u1");
  assert.equal(f("Johari_Invites", edge.id).responder_email, "b@x.com");
  assert.equal(f("Johari_Invites", live.id).responder_email, "c@x.com");
  assert.equal(f("Pulse_Invites", pulse.id).responder_email, "");
  assert.equal(f("Pulse_Invites", already.id).responder_email, "");
});

test("a second run finds nothing, and the per-run cap holds", async () => {
  const db = fakeDb();
  for (let i = 0; i < 40; i++) await db.create("Johari_Invites", { responder_email: `p${i}@x.com`, expires_on: "2026-01-01" });
  assert.equal((await purgeInviteEmails({ db, now: NOW })).Johari_Invites, 30);
  assert.equal((await purgeInviteEmails({ db, now: NOW })).Johari_Invites, 10);
  assert.equal((await purgeInviteEmails({ db, now: NOW })).Johari_Invites, 0);
});
