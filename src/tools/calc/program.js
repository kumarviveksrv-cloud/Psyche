import { facts, headline, table, list, callout, num, pct } from "./format.js";

const LEVELS = [{ v: "novice", l: "New to the subject" }, { v: "intermediate", l: "Some experience" }, { v: "experienced", l: "Experienced" }];
const DELIVERY = [{ v: "blended", l: "Blended" }, { v: "remote", l: "Fully remote" }, { v: "in_person", l: "Mostly in person" }];
// 70-20-10 is a rule of thumb, adjusted here for how new the audience is to the subject.
const SPLIT = { novice: { experience: 40, social: 30, formal: 30 }, intermediate: { experience: 60, social: 20, formal: 20 }, experienced: { experience: 70, social: 20, formal: 10 } };
const PHASES4 = [["Launch", 10, "Set goals, take a baseline and brief managers."], ["Learn", 30, "Build the core knowledge and see the skills modelled."], ["Practise", 35, "Apply on real work with feedback and peer support."], ["Embed", 25, "Reinforce, measure and plan what comes next."]];
const ACT = {
  experience: ["a real work assignment that uses the new skill", "a stretch task with manager feedback", "an on-the-job project reviewed at the end"],
  social: ["peer learning groups", "coaching or mentoring conversations", "a case review with a more experienced colleague"],
  formal: { remote: ["live online workshops", "short self-paced modules"], in_person: ["a facilitated workshop", "a practice lab with observers"], blended: ["a live workshop, in person or online", "short self-paced modules before and after"] },
};
const split = (total, weights) => { // largest remainder, at least 1 each
  const sum = weights.reduce((s, w) => s + w, 0); const raw = weights.map((w) => (w / sum) * total);
  const out = raw.map((r) => Math.max(1, Math.floor(r)));
  let diff = total - out.reduce((s, x) => s + x, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; diff > 0; k = (k + 1) % order.length, diff--) out[order[k][1]] += 1;
  for (let k = out.length - 1; diff < 0 && k >= 0; k--) while (diff < 0 && out[k] > 1) { out[k]--; diff++; }
  return out;
};

export default {
  key: "program", store: "program_designer", name: "Learning Programme Designer", plan: "free",
  tagline: "Turn a learning goal into a week-by-week blueprint with a 70-20-10 mix and measurement points.",
  intro: "Describe the programme and the audience. You get a draft blueprint that you can refine: the split of learning time, the weeks, suggested activities and when to measure.",
  form: { sections: [
    { title: "Programme", fields: [
      { key: "name", label: "Programme name", type: "text", required: true, len: 80 },
      { key: "goal", label: "What should people do differently afterwards?", hint: "One or two sentences about behaviour, not topics", type: "area", len: 300 },
      { key: "participants", label: "Participants", type: "number", int: true, min: 1, max: 100000, required: true },
    ] },
    { title: "Time and audience", fields: [
      { key: "weeks", label: "Programme length (weeks)", type: "number", int: true, min: 1, max: 52, required: true },
      { key: "hours", label: "Learning time per participant per week (hours)", type: "number", min: 0.5, max: 40, required: true },
      { key: "level", label: "Audience experience", type: "select", options: LEVELS, default: "intermediate" },
      { key: "delivery", label: "Delivery", type: "select", options: DELIVERY, default: "blended" },
    ] },
  ] },
  compute(inp) {
    const total = Math.round(inp.weeks * inp.hours * 10) / 10, sp = SPLIT[inp.level];
    const phases = inp.weeks >= 4 ? PHASES4 : inp.weeks >= 2 ? [["Learn and plan", 50, "Build core knowledge and set practice goals."], ["Apply and review", 50, "Use it on real work and review with feedback."]] : [["Intensive", 100, "Learn, practise and plan application in one block."]];
    const wk = split(inp.weeks, phases.map((p) => p[1]));
    let start = 1;
    const rows = phases.map((p, i) => { const from = start, to = start + wk[i] - 1; start = to + 1; return [p[0], wk[i] === 1 ? `Week ${from}` : `Weeks ${from} to ${to}`, p[2]]; });
    const formal = ACT.formal[inp.delivery];
    const blocks = [
      headline("Learning time per participant", `${num(total).s} hours`, `${inp.weeks} week${inp.weeks > 1 ? "s" : ""} at ${num(inp.hours).s} hours a week. Total across ${num(inp.participants, 0).s} participants: ${num(total * inp.participants, 0).s} hours.`),
      table("Learning mix", ["Type", "Share", "Hours each", "Examples"], [
        ["On the job (experience)", pct(sp.experience), num(total * sp.experience / 100), ACT.experience.join("; ")],
        ["With others (social)", pct(sp.social), num(total * sp.social / 100), ACT.social.join("; ")],
        ["Formal learning", pct(sp.formal), num(total * sp.formal / 100), formal.join("; ")],
      ], "The 70-20-10 idea is a rule of thumb, not a proven ratio. It is shifted here towards formal learning for people new to a subject."),
      table("Weekly blueprint", ["Phase", "When", "Focus"], rows),
      list("When to measure", ["End of week 1: a short reaction pulse (Kirkpatrick level 1).", "At the end: a skills check against the starting baseline (level 2).", "30 and 60 days later: ask managers what people now do differently (level 3).", "At 90 days: compare the business measure you chose with its baseline (level 4)."]),
      list("Before launch (ADDIE checklist)", ["Analyse: confirm the behaviour gap and its cause with the Training Needs tool.", "Design: write two or three measurable objectives and match each to an activity.", "Develop: build or buy the content and test it with five people.", "Implement: brief managers on how to support practice.", "Evaluate: agree the measures and who will collect them."]),
      callout(inp.goal ? `Goal: ${inp.goal}` : "Add a goal in behaviour terms. Every activity in the blueprint should trace back to it.", "note"),
    ];
    return { blocks, summary: `${num(total).s} hours over ${inp.weeks} weeks` };
  },
};
