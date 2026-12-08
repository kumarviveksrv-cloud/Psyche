// Short follow-up pulses after a programme. Each person answers six statements on a 1 to 5 agreement scale.
export const CHECKPOINTS = [{ v: "d30", l: "30 days", days: 30 }, { v: "d60", l: "60 days", days: 60 }, { v: "d90", l: "90 days", days: 90 }];
export const MIN_GROUP = 5;
export const ITEMS = {
  participant: [
    { id: "use", theme: "Using it", text: "In the last two weeks I have used something from the programme in my work." },
    { id: "example", theme: "Using it", text: "I can name a specific example where it made my work better." },
    { id: "talk", theme: "Manager support", text: "My manager and I have talked about how to apply what I learned." },
    { id: "room", theme: "Opportunity", text: "I have the time and opportunity to practise it." },
    { id: "block", theme: "Opportunity", text: "Other priorities keep stopping me from using it.", reverse: true },
    { id: "keep", theme: "Staying power", text: "I expect to keep using it over the next month." },
  ],
  manager: [
    { id: "seen", theme: "Using it", text: "I have seen this person use something from the programme." },
    { id: "talk", theme: "Manager support", text: "I have talked with them about how to apply it." },
    { id: "chance", theme: "Opportunity", text: "I have given them chances to practise it at work." },
    { id: "feedback", theme: "Manager support", text: "I have given them feedback on how they are applying it." },
    { id: "better", theme: "Using it", text: "Their work has improved in an area the programme covered." },
    { id: "pressure", theme: "Opportunity", text: "Day-to-day pressure makes it hard for me to support their learning.", reverse: true },
  ],
};
export const ROLES = Object.keys(ITEMS);

// answers: { itemId: 1..5 }. Returns a 0 to 100 index, or null if the answers do not match the items exactly.
export function indexOf(role, answers) {
  const items = ITEMS[role];
  if (!items || !answers || typeof answers !== "object" || Object.keys(answers).length !== items.length) return null;
  let sum = 0;
  for (const it of items) { const v = answers[it.id]; if (!Number.isInteger(v) || v < 1 || v > 5) return null; sum += ((it.reverse ? 6 - v : v) - 1) / 4; }
  return Math.round((sum / items.length) * 100);
}
export const bandOf = (n) => (n >= 75 ? "Green" : n >= 50 ? "Amber" : "Red");

// responses: [{ role, checkpoint, score, answers }]. Any group smaller than MIN_GROUP is withheld so no one can be picked out.
export function aggregate(responses) {
  const out = [];
  for (const cp of CHECKPOINTS) for (const role of ROLES) {
    const rs = responses.filter((r) => r.checkpoint === cp.v && r.role === role);
    if (!rs.length) continue;
    if (rs.length < MIN_GROUP) { out.push({ checkpoint: cp.v, role, n: rs.length, suppressed: true }); continue; }
    const score = Math.round(rs.reduce((s, r) => s + r.score, 0) / rs.length);
    const themes = {};
    for (const it of ITEMS[role]) {
      const m = rs.reduce((s, r) => s + ((it.reverse ? 6 - r.answers[it.id] : r.answers[it.id]) - 1) / 4, 0) / rs.length;
      (themes[it.theme] ||= []).push(m);
    }
    out.push({ checkpoint: cp.v, role, n: rs.length, score, band: bandOf(score), themes: Object.entries(themes).map(([t, v]) => ({ theme: t, score: Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) })) });
  }
  return out;
}
