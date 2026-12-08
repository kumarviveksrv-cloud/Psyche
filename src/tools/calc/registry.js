import tna from "./tna.js";
import budget from "./budget.js";
import program from "./program.js";
import content from "./content.js";
import coachingProgram from "./coaching-program.js";
import lde from "./lde-builder.js";
import oneToOne from "./one-to-one.js";
import questionLibrary from "./question-library.js";

export const CALCS = Object.fromEntries([tna, budget, program, content, coachingProgram, lde, oneToOne, questionLibrary].map((c) => [c.key, c]));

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
};
