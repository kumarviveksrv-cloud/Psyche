import { DIMENSIONS } from "../tools/mirror/questions.js";
import { SCENARIOS } from "../tools/derailment/questions.js";
import { followUps } from "../tools/derailment/engine.js";

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
export const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

// Exactly the 8 dimensions, each an integer 1..5. Anything else is rejected, not trimmed.
export function mirrorAnswers(a) {
  if (!isObj(a)) return null;
  const ids = DIMENSIONS.map((d) => d.id);
  if (Object.keys(a).length !== ids.length || !ids.every((i) => isInt(a[i], 1, 5))) return null;
  return Object.fromEntries(ids.map((i) => [i, a[i]]));
}

// All 12 scenarios, each { most, least } naming two different options of that scenario.
export function scenarioAnswers(s) {
  if (!isObj(s) || Object.keys(s).length !== SCENARIOS.length) return null;
  const out = {};
  for (const sc of SCENARIOS) {
    const a = s[sc.id];
    const ids = sc.options.map((o) => o.id);
    if (!isObj(a) || !ids.includes(a.most) || !ids.includes(a.least) || a.most === a.least) return null;
    out[sc.id] = { most: a.most, least: a.least };
  }
  return out;
}

// Free teaser: the first TEASER_COUNT scenarios only.
export const TEASER_COUNT = 6;
export function teaserAnswers(s) {
  const part = SCENARIOS.slice(0, TEASER_COUNT);
  if (!isObj(s) || Object.keys(s).length !== part.length) return null;
  const out = {};
  for (const sc of part) {
    const a = s[sc.id];
    const ids = sc.options.map((o) => o.id);
    if (!isObj(a) || !ids.includes(a.most) || !ids.includes(a.least) || a.most === a.least) return null;
    out[sc.id] = { most: a.most, least: a.least };
  }
  return out;
}

// Full sitting: valid scenarios plus counts for exactly this person's 4 follow-up items, each 0..3.
export function derailmentAnswers(body) {
  if (!isObj(body) || !isObj(body.counts)) return null;
  const scenarios = scenarioAnswers(body.scenarios);
  if (!scenarios) return null;
  const expected = followUps(scenarios).map((c) => c.id);
  if (Object.keys(body.counts).length !== expected.length || !expected.every((id) => isInt(body.counts[id], 0, 3))) return null;
  return { scenarios, counts: Object.fromEntries(expected.map((id) => [id, body.counts[id]])) };
}

export const cleanName = (v) => {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim();
  return s.length >= 1 && s.length <= 60 ? s : null;
};
export const cleanEmail = (v) => {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  return s.length <= 254 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(s) ? s : null;
};
