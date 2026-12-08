import { headline, table, list, callout, num } from "./format.js";
import { STAGES, THEMES, Q } from "./library.js";

const MINUTES = [{ v: 30, l: "30 minutes" }, { v: 45, l: "45 minutes" }, { v: 60, l: "60 minutes" }];
const SHARE = { checkin: 0.1, goal: 0.15, reality: 0.25, options: 0.25, will: 0.15, close: 0.1 };

export default {
  key: "one-to-one", store: "one_to_one", name: "One-to-One Builder", plan: "professional",
  tagline: "Plan a coaching one-to-one: an agenda with timings and questions to ask at each stage.",
  intro: "Choose the theme and the length. You get an agenda that follows the GROW model, with timings and questions for each stage, and a reminder of coaching habits.",
  form: { sections: [{ title: "The conversation", fields: [
    { key: "name", label: "Who is it with? (a first name or role)", type: "text", len: 40 },
    { key: "theme", label: "What is the main theme?", type: "select", options: THEMES, required: true },
    { key: "minutes", label: "Length", type: "select", options: MINUTES, default: 45 },
    { key: "first", label: "This is our first coaching conversation", type: "check" },
    { key: "topic", label: "What do they want to talk about? (optional)", type: "area", len: 200 },
  ] }] },
  compute(inp) {
    const t = THEMES.find((x) => x.v === inp.theme), m = inp.minutes, mins = (k) => Math.max(2, Math.round(m * SHARE[k]));
    const q = (stage, n) => Q[inp.theme][stage].slice(0, n);
    const rows = [
      ["Check-in", num(mins("checkin"), 0), "How are you? What would make this time useful?", inp.first ? "Explain how you will work: you will ask more than you tell, and they own the actions." : "Ask about progress on the last action."],
      ["Goal", num(mins("goal"), 0), q("goal", 2).join(" "), "Agree one clear topic and what a good outcome looks like."],
      ["Reality", num(mins("reality"), 0), q("reality", 2).join(" "), "Listen. Reflect back what you heard before moving on."],
      ["Options", num(mins("options"), 0), q("options", 2).join(" "), "Ask for their ideas first. Offer yours last, as one option among several."],
      ["Will", num(mins("will"), 0), q("will", 2).join(" "), "Agree a specific action, a date and any support they need."],
      ["Close", num(mins("close"), 0), "What is your main takeaway? How was this conversation for you?", "Write down the action and the next date."],
    ];
    const blocks = [
      headline("Conversation plan", `${m} minutes`, `Theme: ${t.l}.${inp.name ? ` With ${inp.name}.` : ""}${inp.topic ? ` They want to talk about: ${inp.topic}` : ""}`),
      table("Agenda", ["Stage", "Minutes", "Questions to ask", "Your focus"], rows),
      table("More questions to draw on", ["Stage", "Question"], STAGES.flatMap((s) => Q[inp.theme][s.v].slice(2).map((x) => [s.l.split(":")[0], x]))),
      list("Habits to hold on to", ["Ask before you tell. Count to three before you offer a solution.", "Let them own the problem and the plan.", "Summarise what you heard, and check you understood.", "End with a specific action and a date."]),
    ];
    return { blocks, summary: `${t.l}, ${m} minutes` };
  },
};
