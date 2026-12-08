// Plan hierarchy. Plan is read server-side from Clerk public metadata, never trusted from the browser.
export const PLANS = ["free", "essential", "professional", "team"];
// Fails closed: a tool with no known plan is open to nobody.
// Self-declared professional role, asked once after sign-up. It is a filter, not security: "other" is limited to free tools.
export const ROLES = ["hr", "coach", "other"];
export const effectivePlan = (plan, role) => (role === "other" ? "free" : plan || "free");
export const hasAccess = (userPlan, required) => PLANS.includes(required) && PLANS.indexOf(userPlan || "free") >= PLANS.indexOf(required);

// Minimum plan per tool. Free users get Mirror; Derailment starts at Essential. Change here to move a tool behind a paywall.
export const TOOL_PLAN = { mirror: "free", derailment: "essential", roi: "free", "ld-maturity": "free", "psych-safety": "essential", "change-readiness": "professional", "growth-mindset": "professional", "team-dynamics": "professional", "coaching-readiness": "free", "eq-profile": "professional", "bias-habits": "professional", "coaching-habits": "professional", "transfer-readiness": "professional", "business-alignment": "professional", "participant-readiness": "professional", tna: "free", budget: "free", program: "free", content: "free", "coaching-program": "professional", "lde-builder": "professional", "one-to-one": "professional", "question-library": "professional", heatmap: "professional", tracker: "professional", studio: "professional", transferiq: "professional", simulator: "professional" };
