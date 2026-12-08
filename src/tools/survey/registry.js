import { checkDefinition } from "./engine.js";
import ldMaturity from "./defs/ld-maturity.js";
import psychSafety from "./defs/psych-safety.js";
import changeReadiness from "./defs/change-readiness.js";
import growthMindset from "./defs/growth-mindset.js";
import teamDynamics from "./defs/team-dynamics.js";
import coachingReadiness from "./defs/coaching-readiness.js";

// Add a definition here and it gets its API routes, plan gate, and page automatically.
// Value stored in the Assessment_Results "tool" column. These are the existing Airtable select options, so no schema change is needed.
const STORE = { "ld-maturity": "maturity", "psych-safety": "psych_safety", "change-readiness": "change_readiness", "growth-mindset": "growth_mindset", "team-dynamics": "team_dynamics", "coaching-readiness": "coaching_readiness" };
export const SURVEYS = Object.fromEntries([ldMaturity, psychSafety, changeReadiness, growthMindset, teamDynamics, coachingReadiness].map((d) => [d.key, { ...d, store: STORE[d.key] }]));
export const SURVEY_KEYS = Object.keys(SURVEYS);
export const checkAll = () => Object.values(SURVEYS).every(checkDefinition);
