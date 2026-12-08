// Tools shown on the dashboard, grouped. Mirror and the Shadow Map have their own richer rows in dashboard.js.
// "plan" must match TOOL_PLAN in src/plans.js; the server is what actually enforces it.
export const GROUPS = ["Assess", "Plan and design", "Prove"];
export const TOOLS = [
  { group: "Assess", href: "/tools/survey/psych-safety", name: "Psychological Safety Diagnostic", plan: "essential", desc: "How safe it feels in a team to ask questions, admit mistakes and disagree, across seven areas, with what to do about the weakest." },
  { group: "Assess", href: "/tools/survey/team-dynamics", name: "Team Dynamics Analyser", plan: "professional", desc: "Five building blocks of teamwork, from trust to shared results, showing the earliest area to work on." },
  { group: "Assess", href: "/tools/survey/change-readiness", name: "Change Readiness Navigator", plan: "professional", desc: "Six sources of resistance to a planned change, and what to address before it starts." },
  { group: "Assess", href: "/tools/survey/growth-mindset", name: "Growth Mindset Org Audit", plan: "professional", desc: "Compare what an organisation says about learning with what actually happens, area by area." },
  { group: "Assess", href: "/tools/survey/coaching-readiness", name: "Coaching Readiness Assessor", plan: "essential", desc: "Check whether a person is ready to get value from coaching, and what to prepare first." },
  { group: "Assess", href: "/tools/survey/ld-maturity", name: "L&D Maturity Diagnostic", plan: "essential", desc: "Twenty statements across five areas show how mature your learning function is and which area to strengthen first." },
  { group: "Assess", href: "/tools/survey/eq-profile", name: "Emotional Intelligence Profile", plan: "essential", desc: "Strengths and gaps across four areas of emotional intelligence at work, with a next step for each." },
  { group: "Assess", href: "/tools/survey/bias-habits", name: "Cognitive Bias Fingerprint", plan: "essential", desc: "Which decision habits protect you from five groups of common biases, and which do not." },
  { group: "Assess", href: "/tools/survey/coaching-habits", name: "Manager-as-Coach Habit Check", plan: "professional", desc: "Spot the telling and fixing habits that stop people thinking for themselves, and replace them." },
  { group: "Plan and design", href: "/tools/survey/business-alignment", name: "Business Alignment Diagnostic", plan: "professional", desc: "A go or no-go check on a proposed programme against five common ways programmes miss the business." },
  { group: "Plan and design", href: "/tools/survey/participant-readiness", name: "Participant Readiness Profiler", plan: "professional", desc: "Check whether a person is ready to get the most from a development programme, as a readiness index." },
  { group: "Prove", href: "/tools/survey/transfer-readiness", name: "Manager Transfer Readiness Score", plan: "professional", desc: "Whether managers and workplaces will help participants apply what they learn, scored red, amber or green before you launch." },
  { group: "Plan and design", href: "/tools/calc/tna", name: "Training Needs Analysis", plan: "essential", desc: "Rank skill gaps by importance and separate the ones training can fix from the ones it cannot." },
  { group: "Plan and design", href: "/tools/calc/program", name: "Learning Programme Designer", plan: "essential", desc: "Turn a learning goal into a week-by-week blueprint with a 70-20-10 mix and measurement points." },
  { group: "Plan and design", href: "/tools/calc/content", name: "Content Build Estimator", plan: "essential", desc: "Estimate the effort, cost and calendar time to build learning content, with a range and an RFP scope." },
  { group: "Plan and design", href: "/tools/calc/budget", name: "L&D Budget Optimiser", plan: "essential", desc: "Choose which programmes to fund within a fixed budget, and see what you leave out." },
  { group: "Plan and design", href: "/tools/calc/coaching-program", name: "Coaching Programme Designer", plan: "professional", desc: "Plan sessions, themes and practice between sessions, with a three-source measurement plan." },
  { group: "Plan and design", href: "/tools/calc/lde-builder", name: "Leadership Programme Builder", plan: "professional", desc: "Build a first-time manager, management, leadership or individual development programme from a template." },
  { group: "Plan and design", href: "/tools/calc/one-to-one", name: "One-to-One Builder", plan: "professional", desc: "Plan a coaching conversation with timings and questions for each stage." },
  { group: "Plan and design", href: "/tools/calc/question-library", name: "Coaching Question Library", plan: "professional", desc: "Open coaching questions by GROW stage and theme." },
  { group: "Assess", href: "/tools/studio", name: "Self-Coaching Studio", plan: "professional", desc: "Eight reflection modules that build your own Personal Leadership Blueprint. Your answers stay yours and nothing is generated." },
  { group: "Prove", href: "/tools/calc/tracker", name: "Coaching Outcome Tracker", plan: "professional", desc: "Track coaching goals from the person, their manager and the coach at the start, week 6 and week 12." },
  { group: "Assess", href: "/tools/calc/heatmap", name: "Skills Gap Heatmap", plan: "professional", desc: "See where your team's skills fall short across eight clusters, with a heatmap by person and cluster." },
  { group: "Prove", href: "/tools/calc/simulator", name: "Learning Impact Simulator", plan: "professional", desc: "Test the value and cost of a programme on a reference workforce with your own assumptions, in money and in nine-box movement." },
  { group: "Prove", href: "/tools/transferiq", name: "TransferIQ pulses", plan: "professional", desc: "Check 30, 60 and 90 days after a programme whether participants and their managers are using what was learned. Results shown for groups of five or more." },
  { group: "Prove", href: "/tools/roi", name: "Training ROI and impact", plan: "essential", desc: "Build the business case for a programme. Calculate a Phillips ROI, or switch to a Kirkpatrick evaluation against stakeholder expectations. Export to Excel or PDF." },
];
const ORDER = ["free", "essential", "professional", "team"];
export const allowed = (userPlan, need) => ORDER.indexOf(userPlan || "free") >= ORDER.indexOf(need);
export const PLAN_LABEL = { essential: "Essential plan", professional: "Professional plan", team: "Team plan" };
