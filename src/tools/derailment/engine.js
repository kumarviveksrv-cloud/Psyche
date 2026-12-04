import { QUESTIONS, ARCHETYPES } from "./questions.js";
import { CONTENT } from "./content.js";

export const screener = () => QUESTIONS.filter((x) => x.stage === 1);

export const band = (s) => (s >= 70 ? "high" : s >= 40 ? "moderate" : "low");

// Score 0-100 per archetype from answers {id: 1..5}. Only archetypes with at least one answered item appear.
export function score(answers) {
  const out = {};
  for (const a of ARCHETYPES) {
    const items = QUESTIONS.filter((x) => x.archetype === a && answers[x.id] != null);
    if (!items.length) continue;
    const vals = items.map((x) => (x.rev ? 6 - answers[x.id] : answers[x.id]));
    const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
    const s = Math.round(((mean - 1) / 4) * 100);
    out[a] = { score: s, band: band(s), answered: items.length };
  }
  return out;
}

// After the screener, ask the 4 follow-ups for the 3 highest archetypes (ties broken by bank order).
export function followUps(screenerAnswers) {
  const sc = score(screenerAnswers);
  const top = Object.keys(sc)
    .sort((a, b) => sc[b].score - sc[a].score || ARCHETYPES.indexOf(a) - ARCHETYPES.indexOf(b))
    .slice(0, 3);
  return QUESTIONS.filter((x) => x.stage === 2 && top.includes(x.archetype));
}

// Assemble a report from fragments. Falls back gracefully while content is still being written.
export function buildReport(scores) {
  const ranked = Object.entries(scores).sort((a, b) => b[1].score - a[1].score);
  const [primaryKey, primary] = ranked[0] || [];
  if (!primaryKey) return null;
  const c = CONTENT[primaryKey];
  const ready = !!c?.bands;
  return {
    primary: { key: primaryKey, name: c?.name, ...primary },
    secondary: ranked.slice(1, 3).map(([k, v]) => ({ key: k, name: CONTENT[k]?.name, ...v })),
    contentReady: ready,
    sections: ready
      ? { headline: c.bands[primary.band].headline, pattern: c.bands[primary.band].pattern, causes: c.causes, risks: c.risks, plan: c.plan, script: c.script }
      : null,
  };
}
