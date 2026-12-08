// Tools shown on the dashboard, grouped. Mirror and the Shadow Map have their own richer rows in dashboard.js.
// "plan" must match TOOL_PLAN in src/plans.js; the server is what actually enforces it.
export const GROUPS = ["Assess", "Plan and design", "Prove"];
export const TOOLS = [
  { group: "Assess", href: "/tools/survey/psych-safety", name: "Psychological Safety Diagnostic", plan: "essential", desc: "How safe it feels in a team to ask questions, admit mistakes and disagree, across seven areas, with what to do about the weakest." },
  { group: "Assess", href: "/tools/survey/team-dynamics", name: "Team Dynamics Analyser", plan: "professional", desc: "Five building blocks of teamwork, from trust to shared results, showing the earliest area to work on." },
  { group: "Assess", href: "/tools/survey/change-readiness", name: "Change Readiness Navigator", plan: "professional", desc: "Six sources of resistance to a planned change, and what to address before it starts." },
  { group: "Assess", href: "/tools/survey/growth-mindset", name: "Growth Mindset Org Audit", plan: "professional", desc: "Compare what an organisation says about learning with what actually happens, area by area." },
  { group: "Assess", href: "/tools/survey/coaching-readiness", name: "Coaching Readiness Assessor", plan: "free", desc: "Check whether a person is ready to get value from coaching, and what to prepare first." },
  { group: "Assess", href: "/tools/survey/ld-maturity", name: "L&D Maturity Diagnostic", plan: "free", desc: "Twenty statements across five areas show how mature your learning function is and which area to strengthen first." },
  { group: "Prove", href: "/tools/roi", name: "Training ROI and impact", plan: "free", desc: "Build the business case for a programme. Calculate a Phillips ROI, or switch to a Kirkpatrick evaluation against stakeholder expectations. Export to Excel or PDF." },
];
const ORDER = ["free", "essential", "professional", "team"];
export const allowed = (userPlan, need) => ORDER.indexOf(userPlan || "free") >= ORDER.indexOf(need);
export const PLAN_LABEL = { essential: "Essential plan", professional: "Professional plan", team: "Team plan" };
