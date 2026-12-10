import { newToken, hashToken, validTokenShape } from "../lib/tokens.js";
import { cleanEmail, cleanName } from "../lib/validate.js";
import { pulseEmail, activationEmail } from "../lib/email.js";
import { MOMENTS, library, typeOf, promptFor, momentIndex } from "../tools/transferiq/activation.js";
import { json } from "../lib/http.js";
import { CHECKPOINTS, ITEMS, ROLES, indexOf, aggregate } from "../tools/transferiq/pulse.js";

const P = "Programs", INV = "Pulse_Invites", R = "TransferIQ_Pulses";
const DAYS = 21, MAX_PROGRAMS = 20, MAX_PEOPLE = 50;
const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const mask = (e) => { const [u, d] = String(e).split("@"); return `${u[0] || ""}***@${d}`; };
const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const cpOf = (v) => CHECKPOINTS.find((c) => c.v === v);
const mine = async (db, userId, id) => (await db.list(P, { where: { owner_clerk_user_id: userId, program_id: id, type: "transferiq" }, max: 1 }))[0] || null;
const cfg = (r) => { try { return JSON.parse(r.fields.config_json); } catch { return {}; } };
const state = (f) => (f.status !== "completed" && f.expires_on && f.expires_on < day() ? "expired" : f.status);

export async function listPrograms({ db, userId }) {
  const rows = await db.list(P, { where: { owner_clerk_user_id: userId, type: "transferiq" }, max: MAX_PROGRAMS });
  return json({ programs: rows.map((r) => ({ id: r.fields.program_id, ...cfg(r) })) });
}

export async function createProgram({ db, userId, body }) {
  const name = cleanName(body?.name);
  if (!name || !isDate(body?.endDate)) return json({ error: "invalid_input" }, 400);
  const prior = await db.list(P, { where: { owner_clerk_user_id: userId, type: "transferiq" }, max: MAX_PROGRAMS + 1 });
  if (prior.length >= MAX_PROGRAMS) return json({ error: "limit_reached" }, 429);
  const id = crypto.randomUUID();
  await db.create(P, { program_id: id, owner_clerk_user_id: userId, type: "transferiq", status: "active", config_json: JSON.stringify({ name, endDate: body.endDate }) });
  return json({ id, name, endDate: body.endDate }, 201);
}

// Progress per checkpoint comes from invite status only. Answers are never read here.
export async function getProgram({ db, userId, id }) {
  const row = await mine(db, userId, id);
  if (!row) return json({ error: "not_found" }, 404);
  const c = cfg(row), invites = await db.list(INV, { where: { owner_clerk_user_id: userId, program_ref: id }, max: 2000 });
  const checkpoints = CHECKPOINTS.map((cp) => {
    const rows = invites.filter((i) => i.fields.checkpoint === cp.v);
    const due = new Date(Date.parse(c.endDate) + cp.days * 864e5).toISOString().slice(0, 10);
    return { checkpoint: cp.v, label: cp.l, due, sent: rows.length, completed: rows.filter((i) => i.fields.status === "completed").length };
  });
  return json({ id, name: c.name, endDate: c.endDate, checkpoints });
}

// People are entered once per send. Emails are used to send and then only shown masked.
export async function send({ db, mail, env, userId, id, body, from }) {
  const row = await mine(db, userId, id);
  if (!row) return json({ error: "not_found" }, 404);
  const cp = cpOf(body?.checkpoint), fromName = cleanName(body?.fromName);
  const people = Array.isArray(body?.people) ? body.people : [];
  if (!cp || !fromName || people.length < 1 || people.length > MAX_PEOPLE) return json({ error: "invalid_input", max: MAX_PEOPLE }, 400);
  const list = [];
  for (const p of people) {
    const label = cleanName(p?.label), pe = cleanEmail(p?.participantEmail), me = cleanEmail(p?.managerEmail);
    if (!label || !pe || !me || pe === me) return json({ error: "invalid_input" }, 400);
    list.push({ label, pe, me });
  }
  const all = list.flatMap((p) => [p.pe, p.me]);
  if (new Set(all).size !== all.length) return json({ error: "duplicate_email" }, 400);
  const prior = await db.list(INV, { where: { owner_clerk_user_id: userId, program_ref: id, checkpoint: cp.v }, max: 2000 });
  const taken = new Set(prior.map((r) => r.fields.responder_email));
  const dup = all.filter((e) => taken.has(e));
  if (dup.length) return json({ error: "already_invited", emails: dup.map(mask) }, 409);

  const c = cfg(row), created = [], messages = [];
  for (const p of list) for (const [role, email] of [["participant", p.pe], ["manager", p.me]]) {
    const token = newToken();
    const rec = await db.create(INV, { invite_id: crypto.randomUUID(), owner_clerk_user_id: userId, program_ref: id, participant_label: p.label, role, checkpoint: cp.v, responder_email: email, token_hash: await hashToken(token), status: "sent", expires_on: day(DAYS) });
    created.push(rec.id);
    messages.push({ to: email, ...pulseEmail({ fromName, programme: c.name, checkpoint: cp.l, role, link: `${env.APP_ORIGIN}/pulse/${token}`, days: DAYS }) });
  }
  try { await mail(messages); }
  catch { await Promise.allSettled(created.map((rid) => db.update(INV, rid, { status: "expired" }))); return json({ error: "email_failed" }, 502); }
  return json({ sent: messages.length }, 201);
}

export async function results({ db, userId, id }) {
  const row = await mine(db, userId, id);
  if (!row) return json({ error: "not_found" }, 404);
  const rows = await db.list(R, { where: { program_ref: id }, max: 2000 }), responses = [];
  for (const r of rows) { try { responses.push({ role: r.fields.respondent_role, checkpoint: r.fields.checkpoint, score: r.fields.mtrs_score, answers: JSON.parse(r.fields.answers_json) }); } catch { /* skip */ } }
  return json({ groups: aggregate(responses), minGroup: 5 });
}

// Public: the token is the only credential. The response row carries no name, email or token.
async function find(db, token) {
  if (!validTokenShape(token)) return null;
  return (await db.list(INV, { where: { token_hash: await hashToken(token) }, max: 1 }))[0] || null;
}
const gone = (f) => (f.status === "completed" ? "already_completed" : state(f) === "expired" ? "expired" : null);

export async function pulseInfo({ db, token }) {
  const row = await find(db, token);
  if (!row) return json({ error: "not_found" }, 404);
  const g = gone(row.fields);
  if (g) return json({ error: g }, 410);
  if (row.fields.status === "sent") await db.update(INV, row.id, { status: "opened" }).catch(() => {});
  const cp = cpOf(row.fields.checkpoint), prog = (await db.list(P, { where: { program_id: row.fields.program_ref }, max: 1 }))[0];
  const role = ROLES.includes(row.fields.role) ? row.fields.role : "participant";
  return json({ role, checkpoint: cp?.l || "", programme: prog ? cfg(prog).name : "the programme", items: ITEMS[role].map(({ id, text }) => ({ id, text })) });
}

export async function pulseSubmit({ db, token, body }) {
  const row = await find(db, token);
  if (!row) return json({ error: "not_found" }, 404);
  const g = gone(row.fields);
  if (g) return json({ error: g }, 410);
  const role = row.fields.role, score = indexOf(role, body?.answers);
  if (score == null) return json({ error: "invalid_answers" }, 400);
  await db.create(R, { pulse_id: crypto.randomUUID(), program_ref: row.fields.program_ref, respondent_role: role, checkpoint: row.fields.checkpoint, answers_json: JSON.stringify(body.answers), mtrs_score: score });
  await db.update(INV, row.id, { status: "completed" });
  return json({ ok: true });
}

// Manager Activation Library. Fixed content; sending stores nothing, so manager emails are never kept by us.
export const activationLibrary = () => json(library());

export async function activationSend({ mail, body }) {
  const prompt = promptFor(body?.type, body?.moment), fromName = cleanName(body?.fromName), programme = cleanName(body?.programme);
  const managers = Array.isArray(body?.managers) ? body.managers : [];
  if (!prompt || !fromName || !programme || managers.length < 1 || managers.length > MAX_PEOPLE) return json({ error: "invalid_input", max: MAX_PEOPLE }, 400);
  const list = [];
  for (const m of managers) {
    const email = cleanEmail(m?.email), who = m?.who ? cleanName(m.who) : "";
    if (!email || who === null) return json({ error: "invalid_input" }, 400);
    list.push({ email, who });
  }
  if (new Set(list.map((m) => m.email)).size !== list.length) return json({ error: "duplicate_email" }, 400);
  const moment = MOMENTS[momentIndex(body.moment)].l;
  try { await mail(list.map((m) => ({ to: m.email, ...activationEmail({ fromName, programme, moment, prompt, who: m.who }) }))); }
  catch { return json({ error: "email_failed" }, 502); }
  return json({ sent: list.length, type: typeOf(body.type).l }, 201);
}
