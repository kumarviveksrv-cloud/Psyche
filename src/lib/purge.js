// Invite emails are needed to send an invite and to stop the same address being invited twice in a month.
// After that they are removed. Responses never carried the email, so nothing else changes.
export const KEEP_DAYS = 30;
const TABLES = ["Johari_Invites", "Pulse_Invites"];

export async function purgeInviteEmails({ db, now, maxPerTable = 30 }) {
  const cutoff = new Date(now - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
  const cleared = {};
  for (const table of TABLES) {
    const rows = await db.list(table, { before: { field: "expires_on", date: cutoff }, nonEmpty: "responder_email", max: maxPerTable });
    for (const r of rows) await db.update(table, r.id, { responder_email: "" });
    cleared[table] = rows.length;
  }
  return cleared;
}
