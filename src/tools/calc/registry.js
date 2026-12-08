import tna from "./tna.js";
import budget from "./budget.js";
import program from "./program.js";
import content from "./content.js";
import coachingProgram from "./coaching-program.js";
import lde from "./lde-builder.js";
import oneToOne from "./one-to-one.js";
import questionLibrary from "./question-library.js";
import heatmap from "./heatmap.js";
import tracker from "./tracker.js";
import simulator from "./simulator.js";

export const CALCS = Object.fromEntries([tna, budget, program, content, coachingProgram, lde, oneToOne, questionLibrary, heatmap, tracker, simulator].map((c) => [c.key, c]));

// Example inputs, so a first-time visitor can see a result in one click.
export const EXAMPLES = {
  tna: { name: "Frontline managers", headcount: 40, items: [
    { name: "Coaching conversations", importance: 5, required: 4, current: 2, cause: "skill" },
    { name: "Using the reporting system", importance: 4, required: 4, current: 1, cause: "tools" },
    { name: "Giving feedback", importance: 4, required: 4, current: 3, cause: "skill" },
    { name: "Meeting deadlines", importance: 3, required: 4, current: 2, cause: "expectations" }] },
  budget: { budget: 1000000, currency: "INR", programmes: [
    { name: "New manager programme", cost: 400000, participants: 40, impact: 4, alignment: 5, mandatory: false },
    { name: "Safety compliance refresher", cost: 150000, participants: 300, impact: 2, alignment: 2, mandatory: true },
    { name: "Sales skills academy", cost: 500000, participants: 60, impact: 5, alignment: 4, mandatory: false },
    { name: "Leadership offsite", cost: 350000, participants: 20, impact: 3, alignment: 3, mandatory: false }] },
  program: { name: "First-time manager programme", goal: "New managers hold a useful weekly one-to-one with each person in their team.", participants: 30, weeks: 12, hours: 3, level: "novice", delivery: "blended" },
  content: { name: "Onboarding curriculum", currency: "INR", rate: 1500, team: 2, productive: 30, buffer: 15, modules: [
    { name: "Company and culture", format: "elearn_basic", minutes: 30, complexity: "low" },
    { name: "Core systems", format: "elearn_interactive", minutes: 45, complexity: "medium" },
    { name: "Manager workshop", format: "ilt", minutes: 180, complexity: "medium" }] },
  "coaching-program": { name: "Coaching programme for new managers", people: 20, sessions: 6, gap: 3, minutes: 60, currency: "INR", rate: 4000, themes: [{ theme: "2" }, { theme: "3" }, { theme: "6" }, { theme: "15" }] },
  "lde-builder": { name: "Leadership accelerator", type: "mdp", people: 25, outcome: "Managers who coach rather than tell.", hours: 8 },
  "one-to-one": { name: "Priya", theme: "performance", minutes: 45, first: false, topic: "Her team is missing deadlines." },
  "question-library": { theme: "all", stage: "all" },
  tracker: { name: "Asha, first-time manager", goals: [
    { goal: "Hold useful weekly one-to-ones", self_s: 3, mgr_s: 2, coach_s: 3, self_w6: 5, mgr_w6: 4, coach_w6: 5, self_w12: 0, mgr_w12: 0, coach_w12: 0 },
    { goal: "Give clear feedback", self_s: 4, mgr_s: 2, coach_s: 3, self_w6: 5, mgr_w6: 3, coach_w6: 4, self_w12: 0, mgr_w12: 0, coach_w12: 0 }] },
  heatmap: { name: "Sales team", req_self: 3, req_people: 4, req_comm: 4, req_think: 3, req_business: 3, req_collab: 3, req_change: 3, req_tech: 4, people: [
    { who: "Role A", cur_self: 3, cur_people: 2, cur_comm: 3, cur_think: 3, cur_business: 2, cur_collab: 3, cur_change: 3, cur_tech: 4 },
    { who: "Role B", cur_self: 4, cur_people: 3, cur_comm: 4, cur_think: 3, cur_business: 3, cur_collab: 2, cur_change: 2, cur_tech: 3 }] },
  simulator: { name: "Manager programme, core performers", target: "core", headcount: 750, participation: 40, cost: 1500, view: "both", uplift: 0.4, vpp: 4, attr: 15, attrCut: 10, replace: 50 },
};
