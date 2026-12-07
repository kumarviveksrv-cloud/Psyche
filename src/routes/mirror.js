import { DIMENSIONS, MIN_RESPONDERS } from "../tools/mirror/questions.js";
import { gaps, johari, hiddenSelf, blueprint } from "../tools/mirror/engine.js";
import { mirrorAnswers } from "../lib/validate.js";
import { completedResponses } from "./johari.js";
import { json } from "../lib/http.js";

const T = "Assessment_Results";
const where = (userId, extra = {}) => ({ clerk_user_id: userId, tool: "mirror", ...extra });

export function questions({ url }) {
  const session = Number(url.searchParams.get("session"));
  if (![1, 2].includes(session)) return json({ error: "invalid_session" }, 400);
  const ctx = session === 1 ? "home" : "work";
  return json({ session, context: ctx, scale: { min: 1, max: 5 }, dimensions: DIMENSIONS.map((d) => ({ id: d.id, name: d.name, low: d.low, high: d.high, stem: d.stems[ctx] })) });
}

export async function saveSession({ db, userId, body, session }) {
  const answers = mirrorAnswers(body?.answers);
  if (!answers) return json({ error: "invalid_answers" }, 400);
  const existing = await db.list(T, { where: where(userId, { session_no: session }), max: 1 });
  const fields = { answers_json: JSON.stringify(answers), status: "completed", completed_at: new Date().toISOString() };
  if (existing.length) await db.update(T, existing[0].id, fields);
  else await db.create(T, { result_id: crypto.randomUUID(), clerk_user_id: userId, tool: "mirror", session_no: session, ...fields });
  return json({ ok: true, session });
}

export async function loadSessions(db, userId) {
  const rows = await db.list(T, { where: where(userId), max: 10 });
  const by = {};
  for (const r of rows) { try { by[r.fields.session_no] = mirrorAnswers(JSON.parse(r.fields.answers_json)); } catch { /* skip corrupt row */ } }
  return { home: by[1] || null, work: by[2] || null };
}

export async function report({ db, userId }) {
  const { home, work } = await loadSessions(db, userId);
  if (!home || !work) return json({ status: "incomplete", done: { 1: !!home, 2: !!work } });
  const responses = await completedResponses(db, userId);
  const jr = johari(work, responses);
  return json({
    status: "ready",
    dimensions: DIMENSIONS.map(({ id, name, low, high }) => ({ id, name, low, high })),
    gaps: gaps(home, work),
    hiddenSelf: hiddenSelf(home, work, jr),
    blueprint: blueprint(home, work, jr),
    johari: jr,
    johariProgress: { completed: responses.length, needed: MIN_RESPONDERS },
  });
}
