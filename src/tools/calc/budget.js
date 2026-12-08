import { facts, headline, table, list, callout, money, num, pct, CURRENCIES } from "./format.js";

const LEVEL = (label) => [1, 2, 3, 4, 5].map((v) => ({ v, l: `${v}${v === 1 ? ` ${label[0]}` : v === 5 ? ` ${label[1]}` : ""}` }));

export default {
  key: "budget", store: "budget", name: "L&D Budget Optimiser", plan: "free",
  tagline: "Choose which programmes to fund within a fixed budget, and see what you leave out.",
  intro: "Enter your budget and the programmes you are considering. The calculator funds mandatory programmes first, then finds the combination of the rest that gives the most value within the budget.",
  form: { sections: [
    { title: "Budget", fields: [
      { key: "budget", label: "Total learning budget", type: "number", min: 1, max: 1e11, required: true },
      { key: "currency", label: "Currency", type: "select", options: CURRENCIES, default: "INR" },
    ] },
    { title: "Programmes", hint: "Up to 10. Value score is impact multiplied by strategic alignment multiplied by the number of participants.", list: { key: "programmes", title: "Programme", min: 1, max: 10, addLabel: "Add a programme", fields: [
      { key: "name", label: "Programme", type: "text", required: true, len: 80 },
      { key: "cost", label: "Total cost", type: "number", min: 0, max: 1e11, required: true },
      { key: "participants", label: "Participants", type: "number", int: true, min: 1, max: 100000, required: true },
      { key: "impact", label: "Expected business impact", type: "select", options: LEVEL(["Low", "High"]), required: true },
      { key: "alignment", label: "Strategic alignment", type: "select", options: LEVEL(["Low", "High"]), required: true },
      { key: "mandatory", label: "Mandatory (compliance or contractual)", type: "check" },
    ] } },
  ] },
  compute(inp) {
    const cur = inp.currency;
    const P = inp.programmes.map((p, i) => ({ ...p, i, value: p.impact * p.alignment * p.participants }));
    const forced = P.filter((p) => p.mandatory), optional = P.filter((p) => !p.mandatory);
    const forcedCost = forced.reduce((s, p) => s + p.cost, 0);
    const room = Math.max(0, inp.budget - forcedCost);
    // Exact search: at most 2^10 subsets, so no heuristic is needed.
    let best = { value: -1, cost: 0, set: [] };
    for (let mask = 0; mask < 1 << optional.length; mask++) {
      let cost = 0, value = 0, count = 0;
      for (let k = 0; k < optional.length; k++) if (mask & (1 << k)) { cost += optional[k].cost; value += optional[k].value; count++; }
      if (cost > room) continue;
      if (value > best.value || (value === best.value && (cost < best.cost || (cost === best.cost && count < best.set.length)))) best = { value, cost, set: optional.filter((_, k) => mask & (1 << k)) };
    }
    const funded = [...forced, ...best.set].sort((a, b) => a.i - b.i), fundedIds = new Set(funded.map((p) => p.i));
    const deferred = P.filter((p) => !fundedIds.has(p.i));
    const spend = funded.reduce((s, p) => s + p.cost, 0);
    const totalValue = P.reduce((s, p) => s + p.value, 0), fundedValue = funded.reduce((s, p) => s + p.value, 0);
    const reach = (a) => a.reduce((s, p) => s + p.participants, 0);
    const needAll = P.reduce((s, p) => s + p.cost, 0);
    const remaining = inp.budget - spend;
    const blocks = [
      headline("Programmes funded", `${funded.length} of ${P.length}`, forcedCost > inp.budget ? "Mandatory programmes alone exceed the budget." : `${pct(totalValue ? (fundedValue / totalValue) * 100 : 100).s} of the total value score is captured.`),
      facts([{ label: "Planned spend", value: money(cur, spend) }, { label: "Budget remaining", value: money(cur, remaining) }, { label: "People reached", value: num(reach(funded), 0) }, { label: "Needed to fund all", value: money(cur, needAll) }]),
    ];
    if (forcedCost > inp.budget) blocks.push(callout(`Mandatory programmes cost ${money(cur, forcedCost).s}, which is ${money(cur, forcedCost - inp.budget).s} more than the budget. They are shown as funded because they cannot be deferred. Raise the budget or renegotiate their scope.`, "warn"));
    const row = (p, status) => [p.name, money(cur, p.cost), num(p.participants, 0), num(p.value, 0), p.cost > 0 ? num(p.value / p.cost * 1000, 2) : "n/a", status];
    blocks.push(table("Funded", ["Programme", "Cost", "Participants", "Value score", "Value per 1,000", "Status"], funded.map((p) => row(p, p.mandatory ? "Mandatory" : "Funded"))));
    if (deferred.length) {
      blocks.push(table("Deferred", ["Programme", "Cost", "Participants", "Value score", "Value per 1,000", "Status"], deferred.map((p) => row(p, "Deferred")), "Deferred programmes did not fit once the funded set was chosen."));
      const next = [...deferred].sort((a, b) => b.value - a.value || a.cost - b.cost)[0];
      const extra = Math.max(0, next.cost - Math.max(0, remaining));
      blocks.push(list("What extra budget buys", [`The most valuable deferred programme is ${next.name}. ${extra > 0 ? `It would need ${money(cur, extra).s} more budget.` : "It fits in the remaining budget, but only by changing the combination."}`]));
    }
    blocks.push(callout("Value scores are only as good as the ratings behind them. Ask a business leader to rate impact and alignment, and compare their view with yours.", "note"));
    return { blocks, summary: `${funded.length} funded, ${deferred.length} deferred` };
  },
};
