import { validate, score, buildReport, publicDefinition } from "../tools/survey/engine.js";
import { json } from "../lib/http.js";

const T = "Assessment_Results";
const MAX_SITTINGS = 20;

export const questions = ({ def }) => json(publicDefinition(def));

export async function submit({ db, userId, def, body }) {
  const v = validate(def, body);
  if (v.error) return json({ error: v.error }, 400);
  const prior = await db.list(T, { where: { clerk_user_id: userId, tool: def.store }, max: MAX_SITTINGS + 1 });
  if (prior.length >= MAX_SITTINGS) return json({ error: "limit_reached" }, 429);
  const scores = score(def, v.value.answers);
  const report = buildReport(def, scores);
  await db.create(T, {
    result_id: crypto.randomUUID(), clerk_user_id: userId, tool: def.store, status: "completed",
    answers_json: JSON.stringify({ context: v.value.context, answers: v.value.answers }), scores_json: JSON.stringify(scores),
    band: report.band, content_version: def.version, completed_at: new Date().toISOString(),
  });
  return json({ context: v.value.context, report });
}

// Rebuilt from stored scores, so improved wording reaches earlier results without re-taking.
export async function latest({ db, userId, def }) {
  const rows = await db.list(T, { where: { clerk_user_id: userId, tool: def.store, status: "completed" }, sort: [{ field: "completed_at", direction: "desc" }], max: 1 });
  if (!rows.length) return json({ error: "not_found" }, 404);
  const f = rows[0].fields;
  let context = ""; try { context = JSON.parse(f.answers_json).context || ""; } catch { /* older rows */ }
  return json({ completedAt: f.completed_at, context, report: buildReport(def, JSON.parse(f.scores_json)) });
}
