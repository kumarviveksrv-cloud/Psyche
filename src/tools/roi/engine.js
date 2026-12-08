// Training ROI and impact evaluation. Pure functions, no AI. Two methods share one input shape for the program:
//  - phillips: costs and benefits in money, with isolation and confidence adjustments, giving BCR, ROI %, payback.
//  - kirkpatrick: Levels 1 to 4 evidence against stakeholder expectations (Return on Expectations). No money maths.
const MAX = 1e11;
export const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
export const COST_KEYS = ["design", "delivery", "materials", "technology", "facilities", "evaluation", "other"];
export const COST_LABELS = { design: "Design and development", delivery: "Delivery and facilitation", materials: "Materials", technology: "Technology and platform", facilities: "Facilities and travel", evaluation: "Evaluation", other: "Other costs", participantTime: "Participant time" };

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const num = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const text = (v, max) => {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim();
  return s.length >= 1 && s.length <= max ? s : null;
};
const optText = (v, max) => (v == null || v === "" ? "" : text(v, max));
const r2 = (n) => (n == null ? null : Math.round(n * 100) / 100);

function program(p) {
  if (!isObj(p)) return null;
  const name = text(p.name, 80), participants = num(p.participants, 1, 100000);
  if (!name || participants == null || !Number.isInteger(participants) || !CURRENCIES.includes(p.currency)) return null;
  return { name, participants, currency: p.currency };
}

// Returns { value } or { error }. Every field is checked; unknown keys are dropped.
export function validate(body) {
  if (!isObj(body)) return { error: "invalid_input" };
  const prog = program(body.program);
  if (!prog) return { error: "invalid_input" };
  if (body.mode === "phillips") {
    if (!isObj(body.costs)) return { error: "invalid_input" };
    const costs = {};
    for (const k of COST_KEYS) { const v = num(body.costs[k] ?? 0, 0, MAX); if (v == null) return { error: "invalid_input" }; costs[k] = v; }
    const hours = num(body.costs.participantHours ?? 0, 0, 100000), rate = num(body.costs.hourlyCost ?? 0, 0, MAX);
    if (hours == null || rate == null) return { error: "invalid_input" };
    costs.participantHours = hours; costs.hourlyCost = rate;
    if (!Array.isArray(body.benefits) || body.benefits.length < 1 || body.benefits.length > 5) return { error: "invalid_input" };
    const benefits = [];
    for (const b of body.benefits) {
      if (!isObj(b)) return { error: "invalid_input" };
      const name = text(b.name, 80), units = num(b.annualUnits, 0, MAX), value = num(b.unitValue, 0, MAX), iso = num(b.isolation, 0, 100), conf = num(b.confidence, 0, 100);
      if (!name || units == null || value == null || iso == null || conf == null) return { error: "invalid_input" };
      benefits.push({ name, annualUnits: units, unitValue: value, isolation: iso, confidence: conf });
    }
    const intangibles = [];
    for (const t of Array.isArray(body.intangibles) ? body.intangibles.slice(0, 5) : []) { const s = optText(t, 120); if (s === null) return { error: "invalid_input" }; if (s) intangibles.push(s); }
    return { value: { mode: "phillips", program: prog, costs, benefits, intangibles } };
  }
  if (body.mode === "kirkpatrick") {
    const expectation = optText(body.expectation, 300);
    if (expectation === null) return { error: "invalid_input" };
    const investment = body.investment == null || body.investment === "" ? null : num(body.investment, 0, MAX);
    if (body.investment != null && body.investment !== "" && investment == null) return { error: "invalid_input" };
    const l1 = isObj(body.l1) ? { satisfaction: num(body.l1.satisfaction, 1, 5), relevance: num(body.l1.relevance, 1, 5) } : null;
    if (!l1 || l1.satisfaction == null || l1.relevance == null) return { error: "invalid_input" };
    const l2 = isObj(body.l2) ? { pre: num(body.l2.pre, 0, MAX), post: num(body.l2.post, 0, MAX), max: num(body.l2.max, 1, MAX) } : null;
    if (!l2 || l2.pre == null || l2.post == null || l2.max == null || l2.pre > l2.max || l2.post > l2.max) return { error: "invalid_input" };
    if (!Array.isArray(body.l3) || body.l3.length < 1 || body.l3.length > 4) return { error: "invalid_input" };
    const l3 = [];
    for (const b of body.l3) {
      const name = isObj(b) ? text(b.name, 80) : null, applying = isObj(b) ? num(b.applying, 0, 100) : null, target = isObj(b) ? num(b.target, 1, 100) : null;
      if (!name || applying == null || target == null) return { error: "invalid_input" };
      l3.push({ name, applying, target });
    }
    if (!Array.isArray(body.l4) || body.l4.length < 1 || body.l4.length > 4) return { error: "invalid_input" };
    const l4 = [];
    for (const o of body.l4) {
      if (!isObj(o)) return { error: "invalid_input" };
      const name = text(o.name, 80), unit = optText(o.unit, 30), baseline = num(o.baseline, -MAX, MAX), target = num(o.target, -MAX, MAX), actual = num(o.actual, -MAX, MAX);
      if (!name || unit === null || baseline == null || target == null || actual == null || baseline === target) return { error: "invalid_input" };
      l4.push({ name, unit, baseline, target, actual });
    }
    return { value: { mode: "kirkpatrick", program: prog, expectation, investment, l1, l2, l3, l4 } };
  }
  return { error: "invalid_input" };
}

export function computePhillips(inp) {
  const c = inp.costs, n = inp.program.participants;
  const lines = COST_KEYS.map((k) => ({ key: k, label: COST_LABELS[k], amount: c[k] }));
  lines.push({ key: "participantTime", label: COST_LABELS.participantTime, amount: n * c.participantHours * c.hourlyCost });
  const totalCost = lines.reduce((s, l) => s + l.amount, 0);
  const benefits = inp.benefits.map((b) => {
    const gross = b.annualUnits * b.unitValue;
    return { name: b.name, gross: r2(gross), isolation: b.isolation, confidence: b.confidence, adjusted: r2(gross * (b.isolation / 100) * (b.confidence / 100)) };
  });
  // Totals use unrounded values so the Excel export, which uses formulas, agrees to the paisa.
  const totalGross = inp.benefits.reduce((s, b) => s + b.annualUnits * b.unitValue, 0);
  const totalAdjusted = inp.benefits.reduce((s, b) => s + b.annualUnits * b.unitValue * (b.isolation / 100) * (b.confidence / 100), 0);
  const net = totalAdjusted - totalCost;
  const roi = totalCost > 0 ? (net / totalCost) * 100 : null;
  const bcr = totalCost > 0 ? totalAdjusted / totalCost : null;
  const payback = totalAdjusted > 0 ? totalCost / (totalAdjusted / 12) : null;
  let breakEven = null;
  if (totalAdjusted > 0 && totalCost > 0) breakEven = net >= 0 ? { type: "cushion", pct: r2((net / totalAdjusted) * 100) } : { type: "shortfall", pct: r2((totalCost / totalAdjusted - 1) * 100) };
  const verdict = roi == null ? "Add programme costs to see a return." : roi >= 100 ? "Strong return: the adjusted benefits are at least double the cost." : roi > 0 ? "Positive return: the adjusted benefits exceed the cost." : roi === 0 ? "Break-even: the adjusted benefits equal the cost." : "Not yet recovering the cost within the first year.";
  return {
    mode: "phillips", currency: inp.program.currency,
    costs: { lines: lines.map((l) => ({ ...l, amount: r2(l.amount) })), total: r2(totalCost), perParticipant: r2(totalCost / n) },
    benefits: { lines: benefits, totalGross: r2(totalGross), totalAdjusted: r2(totalAdjusted) },
    net: r2(net), roiPct: r2(roi), bcr: r2(bcr), paybackMonths: r2(payback), breakEven, verdict,
    intangibles: inp.intangibles,
  };
}

const lvl = (v, strong, ok) => (v == null ? "unknown" : v >= strong ? "strong" : v >= ok ? "adequate" : "weak");

export function computeKirkpatrick(inp) {
  const l1Index = ((inp.l1.satisfaction + inp.l1.relevance) / 2 / 5) * 100;
  const gainPts = inp.l2.post - inp.l2.pre;
  const normGain = inp.l2.max > inp.l2.pre ? (gainPts / (inp.l2.max - inp.l2.pre)) * 100 : null;
  const behaviours = inp.l3.map((b) => ({ ...b, attainment: r2(Math.min(b.applying / b.target, 1) * 100) }));
  const l3Attain = behaviours.reduce((s, b) => s + Math.min(b.applying / b.target, 1) * 100, 0) / behaviours.length;
  const outcomes = inp.l4.map((o) => ({ ...o, progress: r2(((o.actual - o.baseline) / (o.target - o.baseline)) * 100) }));
  const l4Progress = inp.l4.reduce((s, o) => s + ((o.actual - o.baseline) / (o.target - o.baseline)) * 100, 0) / inp.l4.length;
  const levels = {
    l1: { score: r2(l1Index), status: lvl(l1Index, 80, 60) },
    l2: { gainPoints: r2(gainPts), normalisedGain: r2(normGain), status: lvl(normGain, 70, 30) },
    l3: { attainment: r2(l3Attain), status: lvl(l3Attain, 90, 60), behaviours },
    l4: { progress: r2(l4Progress), status: l4Progress >= 100 ? "strong" : l4Progress >= 60 ? "adequate" : "weak", outcomes },
  };
  const roe = l4Progress >= 100 ? "met" : l4Progress >= 60 ? "partly met" : "not yet met";
  const weak = (k) => levels[k].status === "weak";
  let reading;
  if (roe === "met") reading = ["l1", "l2", "l3"].some(weak) ? "The results target is met, but evidence at an earlier level is weak. Check that the programme, and not other factors, produced the result." : "The results target is met and the evidence holds at every level. This is a credible chain from learning to results.";
  else if (weak("l3")) reading = "Results are behind target and people are not applying the new behaviours. Focus on reinforcement and manager support before changing the programme.";
  else if (weak("l2")) reading = "Results are behind target and the learning gain is low. Revisit the programme design before looking at the workplace.";
  else if (weak("l1")) reading = "Results are behind target and participants did not find the programme relevant. Revisit who it is for and how it is positioned.";
  else reading = "Learning and behaviour look healthy but results lag. Check the target, the time allowed, and whether other conditions are holding the result back.";
  return { mode: "kirkpatrick", currency: inp.program.currency, expectation: inp.expectation, investment: inp.investment, levels, returnOnExpectations: roe, reading };
}

export const compute = (inp) => (inp.mode === "phillips" ? computePhillips(inp) : computeKirkpatrick(inp));
