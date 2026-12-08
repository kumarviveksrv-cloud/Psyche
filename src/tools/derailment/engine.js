import { SCENARIOS, COUNT_ITEMS, COUNT_SCORES, ARCHETYPES } from "./questions.js";
import { CONTENT } from "./content.js";

export const screener = () => SCENARIOS;
export const band = (s) => (s >= 70 ? "high" : s >= 40 ? "moderate" : "low");

const optionArchetype = Object.fromEntries(SCENARIOS.flatMap((s) => s.options.map((o) => [o.id, o.archetype])));

// answers.scenarios = { s1: { most: "s1a", least: "s1c" }, ... }  answers.counts = { c_sp: 0..3, ... }
// Pull (0-100) = how strongly an archetype is chosen as "most like me" versus "least like me". Each archetype appears 6 times, so net runs -6..+6.
export function pull(scenarioAnswers = {}) {
  const net = Object.fromEntries(ARCHETYPES.map((a) => [a, 0]));
  for (const ans of Object.values(scenarioAnswers)) {
    if (ans?.most && ans?.least && ans.most === ans.least) throw new Error("most and least must differ");
    if (ans?.most) net[optionArchetype[ans.most]] += 1;
    if (ans?.least) net[optionArchetype[ans.least]] -= 1;
  }
  return Object.fromEntries(ARCHETYPES.map((a) => [a, Math.round(((net[a] + 6) / 12) * 100)]));
}

// After stage 1, ask 30-day counts for the 4 archetypes with the strongest pull.
export function followUps(scenarioAnswers) {
  const p = pull(scenarioAnswers);
  const top = [...ARCHETYPES].sort((a, b) => p[b] - p[a] || ARCHETYPES.indexOf(a) - ARCHETYPES.indexOf(b)).slice(0, 4);
  return COUNT_ITEMS.filter((c) => top.includes(c.archetype));
}

export function score(answers = {}) {
  const p = pull(answers.scenarios);
  const out = {};
  for (const a of ARCHETYPES) {
    const item = COUNT_ITEMS.find((c) => c.archetype === a);
    const idx = answers.counts?.[item.id];
    const intensity = idx == null ? null : COUNT_SCORES[idx];
    const combined = intensity == null ? p[a] : Math.round(0.5 * p[a] + 0.5 * intensity);
    out[a] = { pull: p[a], intensity, score: combined, band: band(combined) };
  }
  return out;
}

export function buildReport(scores) {
  const ranked = Object.entries(scores).sort((a, b) => b[1].score - a[1].score);
  const [primaryKey, primary] = ranked[0] || [];
  if (!primaryKey) return null;
  const c = CONTENT[primaryKey];
  const ready = !!c?.bands;
  return {
    primary: { key: primaryKey, name: c?.name, ...primary },
    secondary: ranked.slice(1, 3).map(([k, v]) => ({ key: k, name: CONTENT[k]?.name, ...v })),
    all: ranked.map(([k, v]) => ({ key: k, name: CONTENT[k]?.name, score: v.score, band: v.band })),
    contentReady: ready,
    sections: ready
      ? { headline: c.bands[primary.band].headline, pattern: c.bands[primary.band].pattern, causes: c.causes, risks: c.risks, plan: c.plan, script: c.script }
      : null,
  };
}

// Free teaser: the top pattern from a partial set of scenarios. Names one pattern only; no scores, plan or script.
export function teaserLean(partial = {}) {
  const net = Object.fromEntries(ARCHETYPES.map((a) => [a, 0]));
  for (const ans of Object.values(partial)) { net[optionArchetype[ans.most]] += 1; net[optionArchetype[ans.least]] -= 1; }
  const ranked = [...ARCHETYPES].sort((a, b) => net[b] - net[a] || ARCHETYPES.indexOf(a) - ARCHETYPES.indexOf(b));
  const top = ranked[0];
  return { key: top, name: CONTENT[top]?.name || top, clear: net[top] > net[ranked[1]] };
}
