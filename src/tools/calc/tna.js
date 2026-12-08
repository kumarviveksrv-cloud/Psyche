import { facts, headline, table, list, text, callout, num } from "./format.js";

const LEVEL = (label) => [1, 2, 3, 4, 5].map((v) => ({ v, l: `${v}${v === 1 ? ` ${label[0]}` : v === 5 ? ` ${label[1]}` : ""}` }));
const CAUSES = [
  { v: "skill", l: "Lack of knowledge or skill" },
  { v: "expectations", l: "Unclear expectations or standards" },
  { v: "tools", l: "Poor tools, systems or processes" },
  { v: "incentives", l: "Weak incentives or consequences" },
  { v: "motivation", l: "Motivation, confidence or role fit" },
];
const ACTION = {
  expectations: "Clarify expectations first: role briefs, standards and manager conversations. Training will not fix this on its own.",
  tools: "Fix the tools, systems or process first. Train only after they work.",
  incentives: "Review incentives and feedback. Training alone will not change behaviour here.",
  motivation: "Use coaching and manager conversations, and check role fit before investing in training.",
};
const skillAction = (gap) => (gap >= 3 ? "Training: a structured programme over several weeks, with practice and manager support." : gap === 2 ? "Training: a blended programme with practice on real work." : "Training: light-touch support such as job aids, coaching or short practice.");

export default {
  key: "tna", store: "tna", name: "Training Needs Analysis", plan: "free",
  tagline: "Rank skill gaps by importance, and separate the ones training can fix from the ones it cannot.",
  intro: "List the competencies for a role or group. Rate how important each is, the level required and the current level. For each gap, say what is really causing it.",
  form: { sections: [
    { title: "Role or group", fields: [
      { key: "name", label: "Role or group", type: "text", required: true, len: 80 },
      { key: "headcount", label: "People in the group", hint: "Used to size the need", type: "number", int: true, min: 1, max: 100000, required: true },
    ] },
    { title: "Competencies", hint: "Up to 12. Rate each one from 1 (lowest) to 5 (highest).", list: { key: "items", title: "Competency", min: 1, max: 12, addLabel: "Add a competency", fields: [
      { key: "name", label: "Competency", type: "text", required: true, len: 80 },
      { key: "importance", label: "Importance to the role", type: "select", options: LEVEL(["Minor", "Critical"]), required: true },
      { key: "required", label: "Level required", type: "select", options: LEVEL(["Basic", "Expert"]), required: true },
      { key: "current", label: "Current average level", type: "select", options: LEVEL(["Basic", "Expert"]), required: true },
      { key: "cause", label: "Main cause of any gap", hint: "Be honest: is it really a skill problem?", type: "select", options: CAUSES, required: true },
    ] } },
  ] },
  compute(inp) {
    const rows = inp.items.map((c) => {
      const gap = Math.max(0, c.required - c.current), priority = gap * c.importance;
      const action = gap === 0 ? "No development need." : c.cause === "skill" ? skillAction(gap) : ACTION[c.cause];
      return { ...c, gap, priority, training: gap > 0 && c.cause === "skill", action };
    }).sort((a, b) => b.priority - a.priority);
    const needs = rows.filter((r) => r.training), fixes = rows.filter((r) => r.gap > 0 && !r.training);
    const causeLabel = Object.fromEntries(CAUSES.map((c) => [c.v, c.l]));
    const blocks = [
      headline("Gaps that training can fix", `${needs.length} of ${rows.filter((r) => r.gap > 0).length}`, rows.every((r) => r.gap === 0) ? "No gaps found against the required levels." : "Only gaps caused by missing knowledge or skill are training needs. The rest need another fix."),
      facts([{ label: "Competencies assessed", value: num(rows.length, 0) }, { label: "Training needs", value: num(needs.length, 0) }, { label: "Fix another way", value: num(fixes.length, 0) }, { label: "People in the group", value: num(inp.headcount, 0) }]),
      table("Ranked by priority", ["Competency", "Importance", "Required", "Current", "Gap", "Priority", "Main cause", "Recommended action"],
        rows.map((r) => [r.name, num(r.importance, 0), num(r.required, 0), num(r.current, 0), num(r.gap, 0), num(r.priority, 0), causeLabel[r.cause], r.action]),
        "Priority is the gap multiplied by importance, so it runs from 0 to 20."),
    ];
    if (needs.length) blocks.push(list("Start with these training needs", needs.slice(0, 3).map((r) => `${r.name}: gap of ${r.gap}, priority ${r.priority}`)));
    if (fixes.length) blocks.push(list("Fix these before spending on training", fixes.slice(0, 5).map((r) => `${r.name}: ${causeLabel[r.cause].toLowerCase()}`)));
    blocks.push(callout("Ratings are your own judgement. For a board-ready case, back the top priorities with data such as performance results, observations or manager input.", "note"));
    blocks.push(text("Next steps: use the Learning Programme Designer to shape the programme for the top need, and the Training ROI calculator to build the business case."));
    return { blocks, summary: `${needs.length} training needs, ${fixes.length} other fixes` };
  },
};
