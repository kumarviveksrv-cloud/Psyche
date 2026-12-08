import { headline, table, list, callout, num } from "./format.js";
import { STAGES, THEMES, Q, COUNT } from "./library.js";

const ALL = { v: "all", l: "All" };

export default {
  key: "question-library", store: "question_library", name: "Coaching Question Library", plan: "professional", noSave: true,
  tagline: "A bank of coaching questions by GROW stage and theme, to use in one-to-ones.",
  intro: `${COUNT} open questions organised by the four GROW stages (goal, reality, options and will) and six common themes. Choose a theme and a stage, or leave both on All.`,
  form: { sections: [{ title: "Filter", fields: [
    { key: "theme", label: "Theme", type: "select", options: [ALL, ...THEMES], default: "all" },
    { key: "stage", label: "GROW stage", type: "select", options: [ALL, ...STAGES], default: "all" },
  ] }] },
  compute(inp) {
    const themes = inp.theme === "all" ? THEMES : THEMES.filter((t) => t.v === inp.theme), stages = inp.stage === "all" ? STAGES : STAGES.filter((s) => s.v === inp.stage);
    const rows = [];
    for (const t of themes) for (const s of stages) for (const q of Q[t.v][s.v]) rows.push([t.l, s.l.split(":")[0], q]);
    return { summary: `${rows.length} questions`, blocks: [
      headline("Questions shown", String(rows.length), "Use two or three per conversation. Ask, then wait for the answer before you speak."),
      table(null, ["Theme", "Stage", "Question"], rows),
      list("Habits that make questions work", ["Ask one question at a time and leave a pause.", "Ask what and how questions more than why questions, which can sound like blame.", "If you catch yourself giving advice, turn it into a question."]),
      callout("Questions work best when they come from real curiosity. Use these as prompts and put them in your own words.", "note"),
    ] };
  },
};
