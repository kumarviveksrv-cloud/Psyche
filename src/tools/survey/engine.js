// Generic questionnaire engine. A definition is plain data (see defs/*.js); this file knows nothing about any one tool.
// Scoring is deterministic: no AI, no randomness. Every score is a 0-100 mean of the items in a dimension.
export const DEFAULT_SCALE = { min: 1, max: 5, labels: ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree"] };
export const BAND_AT = { mid: 50, high: 75 };
export const bandOf = (s) => (s >= BAND_AT.high ? "high" : s >= BAND_AT.mid ? "mid" : "low");
const scaleOf = (def) => def.scale || DEFAULT_SCALE;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const r0 = (n) => Math.round(n);

// Body: { answers: { itemId: integer }, context?: string }. Every item must be answered; unknown ids are rejected.
export function validate(def, body) {
  if (!isObj(body) || !isObj(body.answers)) return { error: "invalid_answers" };
  const sc = scaleOf(def), ids = new Set(def.items.map((i) => i.id));
  const keys = Object.keys(body.answers);
  if (keys.length !== ids.size || keys.some((k) => !ids.has(k))) return { error: "invalid_answers" };
  const answers = {};
  for (const k of keys) {
    const v = body.answers[k];
    if (!Number.isInteger(v) || v < sc.min || v > sc.max) return { error: "invalid_answers" };
    answers[k] = v;
  }
  let context = "";
  if (body.context != null) {
    if (typeof body.context !== "string") return { error: "invalid_answers" };
    context = body.context.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  }
  return { value: { answers, context } };
}

const norm = (def, item, v) => { const sc = scaleOf(def); const x = item.reverse ? sc.max + sc.min - v : v; return ((x - sc.min) / (sc.max - sc.min)) * 100; };
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

// Returns { overall, dims: [{ key, score, band, stated?, lived?, gap? }] }. Stored as-is; content is attached later at report time.
export function score(def, answers) {
  const dims = def.dimensions.map((d) => {
    const items = def.items.filter((i) => i.dimension === d.key);
    const all = items.map((i) => norm(def, i, answers[i.id]));
    const out = { key: d.key, score: r0(mean(all)), band: null };
    if (def.lenses) {
      const by = (lens) => { const xs = items.filter((i) => i.lens === lens).map((i) => norm(def, i, answers[i.id])); return xs.length ? r0(mean(xs)) : null; };
      out.stated = by("stated"); out.lived = by("lived");
      out.gap = out.stated != null && out.lived != null ? out.stated - out.lived : null;
      out.score = out.lived != null ? out.lived : out.score; // the lived score is the one that counts; stated is the claim
    }
    out.band = bandOf(out.score);
    return out;
  });
  const overall = r0(mean(dims.map((d) => d.score)));
  return { overall, dims };
}

const levelOf = (def, overall) => {
  const L = def.levels; // ascending [{ upTo, name, meaning }], last has upTo 100
  return L.find((l) => overall <= l.upTo) || L[L.length - 1];
};

export function buildReport(def, scores) {
  const meta = Object.fromEntries(def.dimensions.map((d) => [d.key, d]));
  const dims = scores.dims.map((d) => {
    const m = meta[d.key], b = m.bands[d.band];
    return { ...d, name: m.name, summary: m.summary, meaning: b.meaning, actions: b.actions };
  });
  const ranked = [...dims].sort((a, b) => a.score - b.score || def.dimensions.findIndex((x) => x.key === a.key) - def.dimensions.findIndex((x) => x.key === b.key));
  const focus = ranked.filter((d) => d.band !== "high").slice(0, 2);
  const strengths = [...ranked].reverse().filter((d) => d.band !== "low").slice(0, 2);
  const level = levelOf(def, scores.overall);
  const rep = {
    key: def.key, name: def.name, overall: scores.overall, band: bandOf(scores.overall),
    level: { name: level.name, meaning: level.meaning },
    dimensions: dims, focus, strengths,
    bandLabels: def.bandLabels, method: def.method, limits: def.limits,
  };
  if (def.lenses) {
    rep.lenses = def.lenses;
    rep.gaps = dims.filter((d) => d.gap != null).sort((a, b) => b.gap - a.gap).map((d) => ({ key: d.key, name: d.name, stated: d.stated, lived: d.lived, gap: d.gap }));
  }
  return rep;
}

// What the browser may see before answering: items and scale only, never reverse flags, bands or advice.
export function publicDefinition(def) {
  const sc = scaleOf(def);
  const groups = def.dimensions.map((d) => ({ key: d.key, name: d.name, items: def.items.filter((i) => i.dimension === d.key).map((i) => ({ id: i.id, text: i.text })) }));
  return { key: def.key, name: def.name, tagline: def.tagline, intro: def.intro, minutes: def.minutes, perspective: def.perspective, contextLabel: def.contextLabel, scale: sc, count: def.items.length, groups, version: def.version };
}

// Throws on a malformed definition. Run by the test suite so a content mistake can never reach production.
export function checkDefinition(def) {
  const errs = [];
  const dimKeys = def.dimensions.map((d) => d.key);
  if (new Set(dimKeys).size !== dimKeys.length) errs.push("duplicate dimension keys");
  const ids = def.items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) errs.push("duplicate item ids");
  for (const i of def.items) { if (!dimKeys.includes(i.dimension)) errs.push(`item ${i.id}: unknown dimension`); if (!i.text || i.text.length > 220) errs.push(`item ${i.id}: text length`); if (def.lenses && !def.lenses.includes(i.lens)) errs.push(`item ${i.id}: missing lens`); }
  for (const d of def.dimensions) {
    if (def.items.filter((i) => i.dimension === d.key).length < 2) errs.push(`${d.key}: fewer than 2 items`);
    for (const b of ["low", "mid", "high"]) { const x = d.bands?.[b]; if (!x?.meaning || !Array.isArray(x.actions) || !x.actions.length) errs.push(`${d.key}.${b}: incomplete`); }
  }
  if (!def.levels?.length || def.levels.at(-1).upTo !== 100) errs.push("levels must end at 100");
  for (const s of JSON.stringify(def)) if (s === "—") { errs.push("contains an em dash"); break; }
  if (errs.length) throw new Error(`${def.key}: ${errs.join("; ")}`);
  return true;
}
