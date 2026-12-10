import { DIMENSIONS } from "../tools/mirror/questions.js";
import { mirrorAnswers, cleanEmail, cleanName } from "../lib/validate.js";
import { newToken, hashToken, validTokenShape } from "../lib/tokens.js";
import { inviteEmail } from "../lib/email.js";
import { json } from "../lib/http.js";

const T = "Johari_Invites";
const DAYS = 21;
const MIN_INVITE = 3, MAX_INVITE = 5, MAX_PER_30_DAYS = 10;
const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const mask = (e) => { const [u, d] = e.split("@"); return `${u[0]}***@${d}`; };
const status = (f) => (f.status !== "completed" && f.expires_on && f.expires_on < day() ? "expired" : f.status);

// Only completed, well-formed responses count. Individual answers never leave this module except as an aggregate input.
export async function completedResponses(db, ownerId) {
  const rows = await db.list(T, { where: { owner_clerk_user_id: ownerId, status: "completed" }, max: 20 });
  const out = [];
  for (const r of rows) { try { const a = mirrorAnswers(JSON.parse(r.fields.answers_json)); if (a) out.push(a); } catch { /* skip */ } }
  return out;
}

export async function createInvites({ db, mail, env, userId, body }) {
  const fromName = cleanName(body?.fromName);
  const emails = [...new Set((Array.isArray(body?.emails) ? body.emails : []).map(cleanEmail))];
  if (!fromName || emails.some((e) => !e) || emails.length < MIN_INVITE || emails.length > MAX_INVITE) return json({ error: "invalid_request", min: MIN_INVITE, max: MAX_INVITE }, 400);

  const work = await db.list("Assessment_Results", { where: { clerk_user_id: userId, tool: "mirror", session_no: 2 }, max: 1 });
  if (!work.length) return json({ error: "work_session_required" }, 409);

  const mine = await db.list(T, { where: { owner_clerk_user_id: userId }, max: 100 });
  const recent = mine.filter((r) => (r.fields.expires_on || "") >= day(-(30 - DAYS))); // invited within about 30 days
  if (recent.length + emails.length > MAX_PER_30_DAYS) return json({ error: "invite_limit" }, 429);
  const taken = new Set(recent.map((r) => r.fields.responder_email));
  const dup = emails.filter((e) => taken.has(e));
  if (dup.length) return json({ error: "already_invited", emails: dup.map(mask) }, 409);

  const created = [], messages = [];
  for (const email of emails) {
    const token = newToken();
    const row = await db.create(T, {
      invite_id: crypto.randomUUID(), owner_clerk_user_id: userId, owner_display_name: fromName, responder_email: email,
      token_hash: await hashToken(token), status: "sent", expires_on: day(DAYS),
    });
    created.push({ id: row.id, email });
    messages.push({ to: email, ...inviteEmail({ fromName, link: `${env.APP_ORIGIN}/respond/${token}`, days: DAYS }) });
  }
  try { await mail(messages); }
  catch {
    await Promise.allSettled(created.map((c) => db.update(T, c.id, { status: "expired" }))); // no live link for an email that never went out
    return json({ error: "email_failed" }, 502);
  }
  return json({ sent: created.length, invites: created.map((c) => ({ id: c.id, email: mask(c.email), status: "sent" })) }, 201);
}

export async function listInvites({ db, userId }) {
  const rows = await db.list(T, { where: { owner_clerk_user_id: userId }, max: 100 });
  const invites = rows.map((r) => ({ id: r.id, email: r.fields.responder_email ? mask(r.fields.responder_email) : "removed", status: status(r.fields), expiresOn: r.fields.expires_on }));
  return json({ invites, completed: invites.filter((i) => i.status === "completed").length });
}

// Public endpoints: the token is the only credential. Every failure looks the same to the caller.
async function find(db, token) {
  if (!validTokenShape(token)) return null;
  const rows = await db.list(T, { where: { token_hash: await hashToken(token) }, max: 1 });
  return rows[0] || null;
}
const gone = (f) => (f.status === "completed" ? "already_completed" : status(f) === "expired" ? "expired" : null);

export async function respondInfo({ db, token }) {
  const row = await find(db, token);
  if (!row) return json({ error: "not_found" }, 404);
  const g = gone(row.fields);
  if (g) return json({ error: g }, 410);
  if (row.fields.status === "sent") await db.update(T, row.id, { status: "opened" }).catch(() => {});
  return json({
    fromName: row.fields.owner_display_name || "A colleague", scale: { min: 1, max: 5 },
    dimensions: DIMENSIONS.map((d) => ({ id: d.id, name: d.name, low: d.low, high: d.high, stem: d.stems.other })),
  });
}

export async function respondSubmit({ db, token, body }) {
  const row = await find(db, token);
  if (!row) return json({ error: "not_found" }, 404);
  const g = gone(row.fields);
  if (g) return json({ error: g }, 410);
  const answers = mirrorAnswers(body?.answers);
  if (!answers) return json({ error: "invalid_answers" }, 400);
  await db.update(T, row.id, { answers_json: JSON.stringify(answers), status: "completed" });
  return json({ ok: true });
}
