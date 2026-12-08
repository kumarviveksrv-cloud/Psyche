import { facts, headline, table, list, callout, money, num, CURRENCIES } from "./format.js";

// Planning ratios: development hours per finished hour of learning (low, likely, high). Widely quoted ranges vary a lot by source, so treat these as starting points and replace them with your own data.
const FORMATS = [
  { v: "ilt", l: "Instructor-led workshop", r: [25, 43, 80] },
  { v: "vilt", l: "Virtual instructor-led session", r: [30, 50, 90] },
  { v: "elearn_basic", l: "Basic e-learning", r: [40, 80, 120] },
  { v: "elearn_interactive", l: "Interactive e-learning", r: [80, 150, 250] },
  { v: "simulation", l: "Simulation or scenario-based", r: [150, 250, 400] },
  { v: "video", l: "Video", r: [30, 60, 100] },
  { v: "micro", l: "Microlearning", r: [20, 40, 70] },
  { v: "jobaid", l: "Job aid or guide", r: [10, 20, 40] },
];
const COMPLEX = [{ v: "low", l: "Low (simple, stable content)" }, { v: "medium", l: "Medium" }, { v: "high", l: "High (technical, changing or regulated)" }];
const MULT = { low: 0.8, medium: 1, high: 1.3 };

export default {
  key: "content", store: "content_estimator", name: "Content Build Estimator", plan: "free",
  tagline: "Estimate the effort, cost and calendar time to build learning content, with a range.",
  intro: "List the modules you need to build. The estimate uses planning ratios of development hours per finished hour, adjusted for complexity, and gives a low, likely and high case.",
  form: { sections: [
    { title: "Project", fields: [
      { key: "name", label: "Project name", type: "text", required: true, len: 80 },
      { key: "currency", label: "Currency", type: "select", options: CURRENCIES, default: "INR" },
      { key: "rate", label: "Cost per development hour", hint: "Average loaded cost of the people building it", type: "number", min: 0, max: 1e7, required: true },
      { key: "team", label: "People building in parallel", type: "number", int: true, min: 1, max: 50, default: 2 },
      { key: "productive", label: "Productive hours per person per week", type: "number", min: 1, max: 60, default: 30 },
      { key: "buffer", label: "Review and expert input allowance (%)", hint: "Added on top of build hours", type: "number", min: 0, max: 100, default: 15 },
    ] },
    { title: "Modules", hint: "Up to 12. Duration is the finished learning time for the participant.", list: { key: "modules", title: "Module", min: 1, max: 12, addLabel: "Add a module", fields: [
      { key: "name", label: "Module", type: "text", required: true, len: 80 },
      { key: "format", label: "Format", type: "select", options: FORMATS.map(({ v, l }) => ({ v, l })), required: true },
      { key: "minutes", label: "Finished duration (minutes)", type: "number", int: true, min: 5, max: 2400, required: true },
      { key: "complexity", label: "Complexity", type: "select", options: COMPLEX, default: "medium" },
    ] } },
  ] },
  compute(inp) {
    const cur = inp.currency, F = Object.fromEntries(FORMATS.map((f) => [f.v, f]));
    const rows = inp.modules.map((m) => {
      const hrs = m.minutes / 60, mult = MULT[m.complexity], r = F[m.format].r;
      const [lo, mid, hi] = r.map((x) => hrs * x * mult * (1 + inp.buffer / 100));
      return { ...m, hrs, lo, mid, hi };
    });
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0), lo = sum("lo"), mid = sum("mid"), hi = sum("hi"), finished = sum("hrs");
    const cap = inp.team * inp.productive, weeks = (h) => Math.max(1, Math.ceil(h / cap));
    const blocks = [
      headline("Likely build effort", `${num(mid, 0).s} hours`, `Range ${num(lo, 0).s} to ${num(hi, 0).s} hours for ${num(finished).s} hours of finished learning.`),
      facts([{ label: "Likely cost", value: money(cur, mid * inp.rate) }, { label: "Cost range", value: `${money(cur, lo * inp.rate).s} to ${money(cur, hi * inp.rate).s}` }, { label: "Calendar time (likely)", value: `${weeks(mid)} ${weeks(mid) === 1 ? "week" : "weeks"}` }, { label: "Calendar range", value: weeks(lo) === weeks(hi) ? `${weeks(hi)} weeks` : `${weeks(lo)} to ${weeks(hi)} weeks` }]),
      table("By module", ["Module", "Format", "Finished time", "Low (hours)", "Likely (hours)", "High (hours)", "Likely cost"],
        rows.map((r) => [r.name, F[r.format].l, { n: r.minutes, s: `${r.minutes} min` }, num(r.lo, 0), num(r.mid, 0), num(r.hi, 0), money(cur, r.mid * inp.rate)])),
      list("Scope for a request for proposal", [
        `Project: ${inp.name}.`,
        `${rows.length} module${rows.length > 1 ? "s" : ""}, ${num(finished).s} hours of finished learning in total.`,
        `Formats: ${[...new Set(rows.map((r) => F[r.format].l))].join(", ")}.`,
        "Ask each supplier to state: price and what it includes, hours per finished hour they assume, the number of review rounds, who supplies subject experts, and who owns the source files.",
        "Ask for two comparable examples and the names of two clients.",
      ]),
      callout("The ratios behind this estimate are planning rules of thumb. Replace them with your own past project data when you have it, and add time for subject expert availability if it is limited.", "note"),
    ];
    return { blocks, summary: `${num(mid, 0).s} hours likely` };
  },
};
