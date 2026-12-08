// Plan hierarchy. Plan is read server-side from Clerk public metadata, never trusted from the browser.
export const PLANS = ["free", "essential", "professional", "team"];
// Fails closed: a tool with no known plan is open to nobody.
// Self-declared professional role, asked once after sign-up. It is a filter, not security: "other" is limited to free tools.
export const ROLES = ["hr", "coach", "other"];
// plan_until (epoch seconds, set by billing) ends a paid plan automatically, with no scheduled job: once it has passed the person is on free.
// No plan_until means no end date (a plan granted by hand).
export const effectivePlan = (plan, role, until, nowMs = Date.now()) => {
  if (role === "other") return "free";
  const end = Number(until);
  if (plan && plan !== "free" && Number.isFinite(end) && end > 0 && end * 1000 <= nowMs) return "free";
  return plan || "free";
};
export const hasAccess = (userPlan, required) => PLANS.includes(required) && PLANS.indexOf(userPlan || "free") >= PLANS.indexOf(required);

// Minimum plan per tool. Free is the Mirror quick scan only until the Derailment teaser and ROI preview are built; Essential holds the core diagnostics and planning tools. Change here to move a tool behind a paywall.
export const TOOL_PLAN = { mirror: "free", derailment: "essential", roi: "essential", "ld-maturity": "essential", "psych-safety": "essential", "change-readiness": "professional", "growth-mindset": "professional", "team-dynamics": "professional", "coaching-readiness": "essential", "eq-profile": "essential", "bias-habits": "essential", "coaching-habits": "professional", "transfer-readiness": "professional", "business-alignment": "professional", "participant-readiness": "professional", tna: "essential", budget: "essential", program: "essential", content: "essential", "coaching-program": "professional", "lde-builder": "professional", "one-to-one": "professional", "question-library": "professional", heatmap: "professional", tracker: "professional", studio: "professional", transferiq: "professional", simulator: "professional" };
