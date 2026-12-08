import { headline, table, list, callout, num } from "./format.js";

// Four common leadership programme types. Each template is a starting structure to adapt, not a prescription.
const ARCH = ["The Spineless Protector", "The Credit Vampire", "The Comfort Fossil", "The Blame Deflector", "The Capacity Blind", "The Upward Pleaser", "The Fear Merchant", "The Transactional Extractor"];
const TYPES = [
  { v: "ftm", l: "First-time manager programme (90 days)" },
  { v: "mdp", l: "Management development programme (6 months)" },
  { v: "ldp", l: "Leadership development programme (12 months)" },
  { v: "idp", l: "Individual development plan (living document)" },
];
const FTM = [
  ["Moving from doing to leading", "Redefine your role and what success now looks like.", "Write down what you will stop doing yourself."],
  ["One-to-ones and expectations", "Run a useful weekly one-to-one and set clear expectations.", "Hold one-to-ones with every direct report."],
  ["Feedback and recognition", "Give specific, timely feedback and recognise good work.", "Give one piece of feedback a week."],
  ["Delegation and priorities", "Hand over work with clear outcomes and manage your own priorities.", "Delegate one task fully and review it."],
  ["Difficult conversations", "Prepare for and hold a conversation you would rather avoid.", "Hold one difficult conversation."],
  ["Building the team", "Set team norms, run team meetings and build trust.", "Agree three team working norms with the team."],
];
const MDP_SPRINTS = ["Sprint 1: Awareness", "Sprint 2: Skill building", "Sprint 3: Application", "Sprint 4: Embedding"];
const LDP_PILLARS = [
  ["Self", "Know your strengths, blind spots and values, and how others experience you.", "Gather feedback from at least six people and write your leadership profile."],
  ["Others", "Build trust, coach, give feedback and lead people through difficulty.", "Coach two people for the year and review their progress."],
  ["Business", "Understand strategy, finance and the customer, and make decisions with them.", "Run a project tied to a business goal and report the result."],
  ["Change", "Lead change, influence across the organisation and build for the long term.", "Sponsor one change and track how people respond."],
];
const IDP = [
  ["Where I am now", "Strengths, gaps, and what feedback I have had.", "Collect feedback from three sources and summarise it."],
  ["Where I want to go", "The role or contribution I want in the next two to three years.", "Write one sentence on your direction and test it with your manager."],
  ["What I will develop", "Two or three priority skills, linked to the direction.", "Choose priorities where the gap matters most."],
  ["How I will develop", "Mostly on-the-job experience, then people and relationships, then courses.", "Plan one stretch assignment, one mentor and one course at most."],
  ["How I will know", "Measures, check-in dates and who will give me feedback.", "Set a review every quarter and update the plan."],
];

export default {
  key: "lde-builder", store: "lde_builder", name: "Leadership Programme Builder", plan: "professional",
  tagline: "Build a first-time manager, management, leadership or individual development programme from a template.",
  intro: "Choose a programme type and your audience. You get a structured outline you can adapt: phases, focus, practice at work and measurement. The templates are starting points. Adjust them to your organisation.",
  form: { sections: [{ title: "Programme", fields: [
    { key: "name", label: "Programme name", type: "text", required: true, len: 80 },
    { key: "type", label: "Programme type", type: "select", options: TYPES, required: true },
    { key: "people", label: "Participants", type: "number", int: true, min: 1, max: 5000, required: true },
    { key: "outcome", label: "The main outcome you want", type: "area", len: 300 },
    { key: "hours", label: "Hours per month participants can give", type: "number", int: true, min: 1, max: 80, default: 8 },
  ] }] },
  compute(inp) {
    const blocks = [], out = inp.outcome ? ` Outcome: ${inp.outcome}` : "";
    const wk = (n) => `Week ${n}`;
    if (inp.type === "ftm") {
      const rows = FTM.map(([t, f, p], i) => [`Module ${i + 1}`, `Days ${i * 15 + 1} to ${i * 15 + 15}`, t, f, p]);
      blocks.push(headline("90-day first-time manager programme", "6 modules", `${inp.people} participants, about ${num(inp.hours * 3, 0).s} hours each in total.${out}`),
        table("Modules", ["Module", "When", "Topic", "Focus", "Practice at work"], rows),
        list("Measure", ["Day 1: manager and participant rate confidence on each topic from 1 to 10.", "Day 45 and day 90: repeat the ratings, and ask each participant's team two short questions about their manager.", "Day 90: participant and manager agree the next development step."]));
    } else if (inp.type === "mdp") {
      const rows = MDP_SPRINTS.map((s, i) => [s, `Months ${i === 0 ? "1 to 2" : i === 1 ? "2 to 3" : i === 2 ? "4 to 5" : "5 to 6"}`,
        i === 0 ? "Each participant takes a derailment risk assessment and picks one pattern to work on." : i === 1 ? "Skills practice linked to the chosen pattern, in small groups." : i === 2 ? "A real work project that uses the new skill, with a manager sponsor." : "Peer coaching, a share-out and a plan for the next 12 months.",
        i === 0 ? "Identify your pattern and ask two people for feedback." : i === 1 ? "Practise one behaviour a week." : i === 2 ? "Deliver the project and collect results." : "Agree what you will keep doing."]);
      blocks.push(headline("6-month management development programme", "4 sprints", `${inp.people} participants, about ${num(inp.hours * 6, 0).s} hours each in total.${out}`),
        table("Sprints", ["Sprint", "When", "What happens", "Practice at work"], rows),
        table("Pattern to work on in each sprint", ["Derailment pattern", "A good question for the sprint"], ARCH.map((a) => [a, "What would I do differently this month, and who will tell me whether it worked?"]), "Use these alongside the Derailment Risk Radar results. Each participant works on the one pattern that fits them best."),
        list("Measure", ["Start and end: a 360 survey on three chosen behaviours.", "Each sprint: one business metric the project is meant to move.", "Month 6: manager, participant and sponsor review results together."]));
    } else if (inp.type === "ldp") {
      const rows = LDP_PILLARS.map(([p, f, a], i) => [p, `Months ${i * 3 + 1} to ${i * 3 + 3}`, f, a]);
      blocks.push(headline("12-month leadership development programme", "4 pillars", `${inp.people} participants, about ${num(inp.hours * 12, 0).s} hours each over the year.${out}`),
        table("Pillars", ["Pillar", "When", "Focus", "Practice at work"], rows),
        list("Support around the programme", ["A sponsor from senior leadership for each participant.", "A peer group that meets monthly.", "A capstone business project presented at month 12."]),
        list("Measure", ["Month 1 and month 12: a 360 on leadership behaviours.", "Quarterly: progress on the participant's own goals.", "Month 12: the capstone project's business result and promotion or role changes after 12 months."]));
    } else {
      blocks.push(headline("Individual development plan", "5 sections", `A living plan for one person. Review it every quarter.${out}`),
        table("Sections", ["Section", "What to write", "First step"], IDP),
        callout("A plan helps when most of the learning happens through real work, with people who give feedback. Courses should be the smallest part.", "note"));
    }
    return { blocks, summary: `${TYPES.find((t) => t.v === inp.type).l.split(" (")[0]}, ${inp.people} people` };
  },
};
