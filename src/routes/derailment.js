import { SCENARIOS, COUNT_ITEMS, COUNT_CHOICES, INSTRUCTION } from "../tools/derailment/questions.js";
import { followUps, score, buildReport, teaserLean } from "../tools/derailment/engine.js";
import { scenarioAnswers, derailmentAnswers, teaserAnswers, TEASER_COUNT } from "../lib/validate.js";
import { json } from "../lib/http.js";

const T = "Assessment_Results";
export const CONTENT_VERSION = "derailment-draft-1";
const MAX_SITTINGS = 20;

// The browser never receives which archetype an option belongs to.
const publicScenarios = SCENARIOS.map((s) => ({ id: s.id, prompt: s.prompt, options: s.options.map((o) => ({ id: o.id, text: o.text })) }));
const publicItems = (items) => items.map((c) => ({ id: c.id, text: c.text }));

export const questions = () => json({ instruction: INSTRUCTION, scenarios: publicScenarios, countChoices: COUNT_CHOICES, countItems: publicItems(COUNT_ITEMS).length });

export function followups({ body }) {
  const scenarios = scenarioAnswers(body?.scenarios);
  if (!scenarios) return json({ error: "invalid_answers" }, 400);
  return json({ items: publicItems(followUps(scenarios)), choices: COUNT_CHOICES });
}

export async function submit({ db, userId, body }) {
  const answers = derailmentAnswers(body);
  if (!answers) return json({ error: "invalid_answers" }, 400);
  const prior = await db.list(T, { where: { clerk_user_id: userId, tool: "derailment" }, max: MAX_SITTINGS + 1 });
  if (prior.length >= MAX_SITTINGS) return json({ error: "limit_reached" }, 429);
  const scores = score(answers);
  const report = buildReport(scores);
  await db.create(T, {
    result_id: crypto.randomUUID(), clerk_user_id: userId, tool: "derailment", status: "completed",
    answers_json: JSON.stringify(answers), scores_json: JSON.stringify(scores),
    band: report.primary.band, content_version: CONTENT_VERSION, completed_at: new Date().toISOString(),
  });
  return json({ scores, report });
}

export async function latest({ db, userId }) {
  const rows = await db.list(T, { where: { clerk_user_id: userId, tool: "derailment", status: "completed" }, sort: [{ field: "completed_at", direction: "desc" }], max: 1 });
  if (!rows.length) return json({ error: "not_found" }, 404);
  const scores = JSON.parse(rows[0].fields.scores_json);
  return json({ completedAt: rows[0].fields.completed_at, scores, report: buildReport(scores) });
}

// Free teaser: stateless. Six of the twelve scenarios; the result names one pattern and nothing else.
export const teaserQuestions = () => json({ instruction: INSTRUCTION, total: SCENARIOS.length, scenarios: publicScenarios.slice(0, TEASER_COUNT) });

export function teaser({ body }) {
  const a = teaserAnswers(body?.scenarios);
  if (!a) return json({ error: "invalid_answers" }, 400);
  const { name, clear } = teaserLean(a);
  return json({ lean: { name, clear }, answered: TEASER_COUNT, total: SCENARIOS.length });
}
