import { facts, headline, table, list, callout, money, num, pct } from "./format.js";
import { CELLS, POP_SIZE } from "./pms-reference.js";

const TARGETS = [
  { v: "all", l: "Everyone", test: () => true },
  { v: "low", l: "Developing performers (rating 1 or 2)", test: (p) => p <= 2 },
  { v: "core", l: "Core performers (rating 3)", test: (p) => p === 3 },
  { v: "high", l: "High performers (rating 4 or 5)", test: (p) => p >= 4 },
];
const VIEWS = [{ v: "both", l: "Money and nine-box" }, { v: "money", l: "Money" }, { v: "nine", l: "Nine-box movement" }];

export default {
  key: "simulator", store: "simulator", name: "Learning Impact Simulator", plan: "professional",
  tagline: "Test the value and cost of a development programme on a reference workforce, using your own assumptions.",
  intro: "This is a scenario model, not a forecast. It uses a reference workforce of 750 simulated employees from the PMS Toolkit (ratings and salaries in US dollars) and applies the assumptions you set. Change one assumption at a time and watch what moves. The result is only as good as the numbers you put in.",
  form: { sections: [
    { title: "Scenario", fields: [
      { key: "name", label: "Scenario name", type: "text", required: true, len: 80 },
      { key: "target", label: "Who is the programme for?", type: "select", options: TARGETS.map(({ v, l }) => ({ v, l })), default: "all" },
      { key: "headcount", label: "Scale to my workforce (people)", hint: "Leave at 750 to use the reference workforce as it is", type: "number", int: true, min: 10, max: 500000, default: 750 },
      { key: "participation", label: "Share of the group who take part (%)", type: "number", min: 1, max: 100, default: 40 },
      { key: "cost", label: "Cost per participant (USD)", type: "number", min: 0, max: 1e6, required: true },
      { key: "view", label: "Show", type: "select", options: VIEWS, default: "both" },
    ] },
    { title: "Assumptions you are testing", hint: "Defaults are cautious placeholders. Replace them with numbers you can defend.", fields: [
      { key: "uplift", label: "Average rating improvement for participants (points)", hint: "0.3 means about three in ten move up a full rating point", type: "number", min: 0, max: 1.5, default: 0.3 },
      { key: "vpp", label: "Value of one rating point (% of salary)", type: "number", min: 0, max: 30, default: 4 },
      { key: "attr", label: "Yearly attrition in this group (%)", type: "number", min: 0, max: 60, default: 15 },
      { key: "attrCut", label: "Attrition reduced by the programme (% of attrition)", type: "number", min: 0, max: 60, default: 10 },
      { key: "replace", label: "Cost to replace a leaver (% of salary)", type: "number", min: 0, max: 300, default: 50 },
    ] },
  ] },
  compute(inp) {
    const T = TARGETS.find((t) => t.v === inp.target), k = inp.headcount / POP_SIZE, p = inp.participation / 100;
    const cells = CELLS.filter((c) => T.test(c.perf)).map((c) => ({ ...c, avg: c.usd / c.n, people: c.n * k, part: c.n * k * p }));
    const people = cells.reduce((s, c) => s + c.people, 0), part = cells.reduce((s, c) => s + c.part, 0);
    const salary = cells.reduce((s, c) => s + c.part * c.avg, 0), cost = part * inp.cost;
    const perPoint = salary * (inp.vpp / 100), prod = perPoint * inp.uplift, ret = salary * (inp.attr / 100) * (inp.attrCut / 100) * (inp.replace / 100);
    const calc = (f) => { const v = prod * f + ret * f; return { value: v, net: v - cost, roi: cost > 0 ? ((v - cost) / cost) * 100 : null }; };
    const lo = calc(0.5), mid = calc(1), hi = calc(1.5);
    const be = perPoint > 0 ? Math.max(0, (cost - ret) / perPoint) : null;
    const blocks = [];
    if (part < 1) return { blocks: [callout("No one takes part under these settings. Raise the workforce size or the share who take part.", "warn")], summary: "No participants" };

    // Nine-box: a share of participants moves up by the whole and fractional parts of the uplift.
    const whole = Math.floor(inp.uplift), frac = inp.uplift - whole, after = {};
    const key = (r, q) => `${r}|${q}`;
    for (const c of CELLS) after[key(c.perf, c.pot)] = c.n * k;
    for (const c of cells) {
      after[key(c.perf, c.pot)] -= c.part;
      const a = Math.min(5, c.perf + whole), b = Math.min(5, c.perf + whole + 1);
      after[key(a, c.pot)] = (after[key(a, c.pot)] || 0) + c.part * (1 - frac);
      after[key(b, c.pot)] = (after[key(b, c.pot)] || 0) + c.part * frac;
    }
    const hiBefore = CELLS.filter((c) => c.perf >= 4).reduce((s, c) => s + c.n * k, 0), hiAfter = Object.entries(after).filter(([id]) => Number(id.split("|")[0]) >= 4).reduce((s, [, v]) => s + v, 0);
    const pots = [...new Set(CELLS.map((c) => c.pot))].sort();

    if (inp.view !== "nine") {
      blocks.push(
        headline("Net value, likely case", mid.net >= 0 ? money("USD", mid.net).s : `-${money("USD", -mid.net).s}`, `${num(part, 0).s} participants out of ${num(people, 0).s} in the group. Programme cost ${money("USD", cost).s}.`),
        facts([{ label: "Value, likely case", value: money("USD", mid.value) }, { label: "Return, likely case", value: mid.roi == null ? "n/a" : pct(mid.roi, 0) }, { label: "Return range", value: lo.roi == null ? "n/a" : `${pct(lo.roi, 0).s} to ${pct(hi.roi, 0).s}` }, { label: "Break-even improvement", value: be == null ? "n/a" : `${num(be, 2).s} rating points` }]),
        table("Where the value comes from (likely case)", ["Source", "Value (USD)", "How it is worked out"], [
          ["Better performance", money("USD", prod), `Participants' salary x ${inp.vpp}% per rating point x ${inp.uplift} points`],
          ["Fewer leavers", money("USD", ret), `Participants' salary x ${inp.attr}% attrition x ${inp.attrCut}% reduction x ${inp.replace}% replacement cost`],
          ["Programme cost", money("USD", -cost), `${num(part, 0).s} participants x ${money("USD", inp.cost).s}`]]),
        table("Range on the improvement you assumed", ["Case", "Value (USD)", "Net (USD)", "Return"], [
          ["Low (half of the value)", money("USD", lo.value), money("USD", lo.net), lo.roi == null ? "n/a" : pct(lo.roi, 0)],
          ["Likely", money("USD", mid.value), money("USD", mid.net), mid.roi == null ? "n/a" : pct(mid.roi, 0)],
          ["High (1.5 times the value)", money("USD", hi.value), money("USD", hi.net), hi.roi == null ? "n/a" : pct(hi.roi, 0)]]));
    }
    if (inp.view !== "money") {
      blocks.push(
        headline("High performers (rating 4 or 5)", `${num(hiBefore, 0).s} to ${num(hiAfter, 0).s}`, `Across the whole workforce of ${num(inp.headcount, 0).s}, if the programme delivers ${inp.uplift} points of improvement to ${inp.participation}% of ${T.l.toLowerCase()}.`),
        table("Rating movement across the workforce", ["Performance rating", "Potential rating", "People before", "People after", "Change"],
          [5, 4, 3, 2, 1].flatMap((r) => pots.map((q) => { const b = (CELLS.find((c) => c.perf === r && c.pot === q)?.n || 0) * k, a = after[key(r, q)] || 0; return [{ n: r, s: String(r) }, { n: q, s: String(q) }, num(b, 0), num(a, 0), num(a - b, 0)]; }))));
    }
    blocks.push(list("Read this before you use the numbers", ["The reference workforce is a simulation, so the shape is typical but not real. Replace the scale and salary level with your own.", "Rating improvement and the value of a rating point are your assumptions. Test a low and a high value before you present a result.", "Break-even improvement is the rating gain you need for the programme to pay for itself. Ask whether that is believable before asking what the return is."]),
      callout("This model shows what follows from your assumptions. It does not show that the programme will work. Measure real results with the ROI tool after delivery.", "note"));
    return { blocks, summary: `Net ${money("USD", mid.net).s}, ${num(part, 0).s} participants` };
  },
};
