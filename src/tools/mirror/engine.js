import { DIMENSIONS, MIN_RESPONDERS } from "./questions.js";
import { GAP_RULES, PHRASES, FRAGMENTS } from "./content.js";

const toScore = (v) => (v - 1) * 25; // 1..5 -> 0..100
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const pole = (s) => (s >= 60 ? "high" : s <= 40 ? "low" : null);

export const severity = (abs) => (abs < 15 ? "none" : abs < 30 ? "mild" : "strong");

// home and work: { voice: 1..5, ... }
export function gaps(home, work) {
  return DIMENSIONS.filter((d) => home[d.id] != null && work[d.id] != null)
    .map((d) => {
      const h = toScore(home[d.id]), w = toScore(work[d.id]);
      const gap = w - h;
      const sev = severity(Math.abs(gap));
      const dir = gap > 0 ? "up" : "down";
      const kind = sev === "none" ? "consistent" : GAP_RULES[d.id][dir];
      const frag = sev === "none" ? null : FRAGMENTS[d.id][dir];
      return { id: d.id, name: d.name, home: h, work: w, gap, severity: sev, direction: sev === "none" ? null : dir, kind, summary: sev === "none" ? FRAGMENTS[d.id].consistent : frag.insight, experiment: frag?.experiment || null };
    })
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
}

// responses: array of { voice: 1..5, ... } from colleagues. Returns null until MIN_RESPONDERS are in.
export function johari(work, responses) {
  if (!Array.isArray(responses) || responses.length < MIN_RESPONDERS) return null;
  return DIMENSIONS.map((d) => {
    const others = Math.round(mean(responses.map((r) => toScore(r[d.id]))));
    const self = toScore(work[d.id]);
    const diff = others - self;
    const quadrant = Math.abs(diff) < 20 ? "open" : "blind";
    return { id: d.id, name: d.name, self, others, diff, quadrant, othersPole: pole(others) };
  });
}

// A hidden self: strongly different at home, and colleagues see only the work version.
export function hiddenSelf(home, work, johariRows) {
  return DIMENSIONS.filter((d) => Math.abs(toScore(home[d.id]) - toScore(work[d.id])) >= 25)
    .filter((d) => !johariRows || Math.abs(johariRows.find((r) => r.id === d.id).others - toScore(work[d.id])) < 20)
    .map((d) => ({ id: d.id, name: d.name, homePole: pole(toScore(home[d.id])) }))
    .filter((x) => x.homePole);
}

// Three-sentence Professional Identity Blueprint assembled from templates. No AI.
export function blueprint(home, work, johariRows) {
  const strengths = DIMENSIONS.map((d) => ({ id: d.id, s: toScore(work[d.id]) }))
    .filter((x) => pole(x.s))
    .sort((a, b) => Math.abs(b.s - 50) - Math.abs(a.s - 50))
    .slice(0, 2)
    .map((x) => PHRASES[x.id][pole(x.s)]);
  const s1 = strengths.length === 2 ? `At my best, I ${strengths[0]}, and I ${strengths[1]}.`
    : strengths.length === 1 ? `At my best, I ${strengths[0]}.`
    : "At my best, I adapt my style to what the moment needs.";

  const hid = hiddenSelf(home, work, johariRows)[0];
  const s2 = hid ? `Outside work I ${PHRASES[hid.id][hid.homePole]}, and I want to bring more of that into how I lead.`
    : "I am consistent between work and home, which makes me predictable and trusted.";

  const blind = johariRows?.filter((r) => r.quadrant === "blind" && r.othersPole).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0];
  const neg = gaps(home, work).find((g) => g.kind === "negative");
  const s3 = blind ? `My blind spot to watch is that colleagues see me as someone who will ${PHRASES[blind.id][blind.othersPole]} more than I realise.`
    : neg ? `Under pressure I can drift from my natural way of working, so I will protect my habit to ${PHRASES[neg.id][neg.direction === "down" ? pole(neg.home) || "high" : "high"]}.`
    : "I will keep asking colleagues for honest feedback to find what I cannot see.";
  return [s1, s2, s3];
}
