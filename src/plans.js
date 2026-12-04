// Plan hierarchy. Plan is read server-side from Clerk public metadata, never trusted from the browser.
export const PLANS = ["free", "essential", "professional", "team"];
export const hasAccess = (userPlan, required) => PLANS.indexOf(userPlan || "free") >= PLANS.indexOf(required);
