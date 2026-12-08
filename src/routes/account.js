import { json } from "../lib/http.js";

// Right to access and right to erasure (DPDPA 2023). Everything is keyed by Clerk user id.
// Cloudflare limits subrequests per invocation, so erasure works inside a call budget and reports `complete`.
// Calling it again continues where it stopped. Users is removed last so a retry can still find the account.
const OWN = [["Assessment_Results", "clerk_user_id"], ["Calculator_Runs", "clerk_user_id"], ["Action_Plans", "clerk_user_id"], ["Scenario_Runs", "clerk_user_id"],
  ["Coaching_Progress", "clerk_user_id"], ["Downloads", "clerk_user_id"], ["Johari_Invites", "owner_clerk_user_id"], ["Pulse_Invites", "owner_clerk_user_id"], ["Workspace_Members", "clerk_user_id"]];
const BUDGET = 45;
class OutOfBudget extends Error {}

function metered(db, budget) {
  let used = 0; const spend = () => { if (++used > budget) throw new OutOfBudget(); };
  return {
    list: (...a) => (spend(), db.list(...a)),
    remove: (...a) => (spend(), db.remove(...a)),
    update: (...a) => (spend(), db.update(...a)),
  };
}

// Deletes every row matching `where`, 100 at a time.
async function purge(db, table, where) {
  let n = 0;
  for (let round = 0; round < 500; round++) {
    const rows = await db.list(table, { where, max: 100 });
    if (!rows.length) return n;
    for (let i = 0; i < rows.length; i += 10) await db.remove(table, rows.slice(i, i + 10).map((r) => r.id));
    n += rows.length;
  }
  throw new OutOfBudget();
}

export async function erase(rawDb, userId, budget = BUDGET) {
  const db = metered(rawDb, budget), counts = {};
  const add = (k, n) => { counts[k] = (counts[k] || 0) + n; };
  try {
    // Programmes first: their invites and anonymous responses are keyed by program_ref, not by the user.
    for (const [table, field] of [["Programs", "owner_clerk_user_id"], ["Workspaces", "owner_clerk_user_id"]]) {
      for (;;) {
        const rows = await db.list(table, { where: { [field]: userId }, max: 100 });
        if (!rows.length) break;
        for (const r of rows) {
          if (table === "Programs") {
            add("TransferIQ_Pulses", await purge(db, "TransferIQ_Pulses", { program_ref: r.fields.program_id }));
            add("Pulse_Invites", await purge(db, "Pulse_Invites", { program_ref: r.fields.program_id }));
          } else add("Workspace_Members", await purge(db, "Workspace_Members", { workspace_id: r.fields.workspace_id }));
          await db.remove(table, [r.id]); add(table, 1);
        }
      }
    }
    for (const [table, field] of OWN) add(table, await purge(db, table, { [field]: userId }));
    // Payment records are kept for tax and audit, but detached from the person.
    const bills = await db.list("Billing_Events", { where: { clerk_user_id: userId }, max: 100 });
    for (const b of bills) await db.update("Billing_Events", b.id, { clerk_user_id: "erased", payload_json: "" });
    if (bills.length) counts.Billing_Events_anonymised = bills.length;
    if (bills.length === 100) throw new OutOfBudget();
    add("Users", await purge(db, "Users", { clerk_user_id: userId }));
  } catch (e) {
    if (e instanceof OutOfBudget) return { complete: false, counts };
    throw e;
  }
  return { complete: true, counts };
}

const strip = (f) => { const { token_hash, ...rest } = f; return rest; };

// Everything held about the user, as JSON. Anonymous pulse responses are not personal data and are left out.
export async function exportData({ db, userId, plan }) {
  const out = { exported_at: new Date().toISOString(), user_id: userId, plan, tables: {} };
  const tables = [["Users", "clerk_user_id"], ...OWN.filter(([t]) => t !== "Workspace_Members"), ["Programs", "owner_clerk_user_id"], ["Billing_Events", "clerk_user_id"]];
  for (const [table, field] of tables) out.tables[table] = (await db.list(table, { where: { [field]: userId }, max: 100 })).map((r) => strip(r.fields));
  return json(out, 200, { "content-disposition": 'attachment; filename="psyche-my-data.json"' });
}

export async function deleteAccount({ db, env, userId, body, deleteUser }) {
  if (body?.confirm !== "DELETE") return json({ error: "confirmation_required" }, 400);
  const r = await erase(db, userId);
  if (!r.complete) return json({ error: "partial", complete: false }, 202);
  if (deleteUser) { try { await deleteUser(env, userId); } catch { return json({ error: "sign_in_removal_failed", complete: true }, 502); } }
  return json({ ok: true, complete: true, counts: r.counts });
}
