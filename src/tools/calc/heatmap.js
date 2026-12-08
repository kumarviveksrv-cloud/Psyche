import { headline, table, list, callout, num } from "./format.js";
import { CLUSTERS } from "./competencies.js";

const LEVELS = [1, 2, 3, 4, 5].map((n) => ({ v: n, l: ["1 Beginner", "2 Developing", "3 Competent", "4 Strong", "5 Expert"][n - 1] }));
const reqField = (c) => ({ key: `req_${c.v}`, label: `Level needed: ${c.l}`, type: "number", int: true, min: 1, max: 5, default: 3 });
const curField = (c) => ({ key: `cur_${c.v}`, label: c.l, type: "select", options: LEVELS, default: 3 });

export default {
  key: "heatmap", store: "heatmap", name: "Skills Gap Heatmap", plan: "professional",
  tagline: "See where your team's skills fall short of what the work needs, across eight skill clusters.",
  intro: "Set the level the work needs in each cluster, then rate each person (or role) from 1 to 5. You get a heatmap of gaps by person and cluster, the clusters with the largest gaps, and the competencies to look at first. Rate each cluster with the listed competencies in mind.",
  form: { sections: [
    { title: "Name", fields: [{ key: "name", label: "Team or group name", type: "text", required: true, len: 80 }] },
    { title: "Level the work needs", hint: "1 is beginner and 5 is expert. Use the level the role needs to do the work well.", fields: CLUSTERS.map(reqField) },
    { title: "People or roles", hint: "Up to 12. Use first names or role names.", list: { key: "people", title: "Person or role", min: 1, max: 12, addLabel: "Add a person", fields: [{ key: "who", label: "Name or role", type: "text", required: true, len: 40 }, ...CLUSTERS.map(curField)] } },
  ] },
  compute(inp) {
    const gap = (p, c) => Math.max(0, inp[`req_${c.v}`] - p[`cur_${c.v}`]);
    const rows = inp.people.map((p) => ({ who: p.who, gaps: CLUSTERS.map((c) => gap(p, c)) }));
    const avg = CLUSTERS.map((c, i) => rows.reduce((s, r) => s + r.gaps[i], 0) / rows.length);
    const order = CLUSTERS.map((c, i) => ({ c, i, a: avg[i], n: rows.filter((r) => r.gaps[i] > 0).length })).sort((a, b) => b.a - a.a || b.n - a.n);
    const total = avg.reduce((s, x) => s + x, 0), top = order.filter((o) => o.a > 0).slice(0, 3);
    const blocks = [
      headline("Average gap per cluster", `${num(total / CLUSTERS.length, 2).s} levels`, top.length ? `Largest gaps: ${top.map((o) => o.c.l).join(", ")}.` : "No gaps against the levels you set."),
      { type: "heatmap", title: "Gap by person and cluster (levels short of what the work needs)", columns: CLUSTERS.map((c) => c.l), rows: rows.map((r) => ({ label: r.who, values: r.gaps })), max: 4, footer: ["Average", ...avg.map((a) => num(a, 1).s)] },
      table("Clusters ranked by gap", ["Cluster", "Average gap", "People with a gap", "Competencies to look at first"], order.map((o) => [o.c.l, num(o.a, 2), { n: o.n, s: `${o.n} of ${rows.length}` }, o.a > 0 ? o.c.items.slice(0, 4).join(", ") : "None"])),
    ];
    if (top.length) blocks.push(list("Where to start", top.map((o) => `${o.c.l}: ${o.n} of ${rows.length} people are below the level needed. Check which of these competencies matter most for the work: ${o.c.items.join(", ")}.`)));
    blocks.push(callout("A gap on this map is a prompt to look closer, not a training order. Check whether the cause is skill, or something else such as tools, time or expectations, before you choose a solution.", "note"));
    return { blocks, summary: `${rows.length} people, largest gap ${top[0]?.c.l || "none"}` };
  },
};
