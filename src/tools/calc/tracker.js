import { headline, table, list, callout, num } from "./format.js";

const SRC = ["self", "mgr", "coach"], CP = [["s", "Start"], ["w6", "Week 6"], ["w12", "Week 12"]];
const fields = [{ key: "goal", label: "Coaching goal", type: "text", required: true, len: 120 },
  ...CP.flatMap(([k, l]) => [["self", "the person"], ["mgr", "their manager"], ["coach", "the coach"]].map(([s, w]) => ({ key: `${s}_${k}`, label: `${l}: rating from ${w} (1 to 10, leave 0 if not rated)`, type: "number", int: true, min: 0, max: 10, default: 0 })))];

const avgAt = (g, k) => { const v = SRC.map((s) => g[`${s}_${k}`]).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

export default {
  key: "tracker", store: "outcome_tracker", name: "Coaching Outcome Tracker", plan: "professional",
  tagline: "Track progress on coaching goals from three sources at the start, week 6 and week 12.",
  intro: "Add the coaching goals and rate each from 1 to 10 at the start, at week 6 and at week 12. Ratings come from three sources: the person, their manager and the coach. Save the run, then open it at each checkpoint and add the new ratings.",
  form: { sections: [
    { title: "Coaching", fields: [{ key: "name", label: "Person or programme", type: "text", required: true, len: 80 }] },
    { title: "Goals", hint: "Up to 5. Leave a rating at 0 until you have it.", list: { key: "goals", title: "Goal", min: 1, max: 5, addLabel: "Add a goal", fields } },
  ] },
  compute(inp) {
    const rows = inp.goals.map((g) => {
      const a = CP.map(([k]) => avgAt(g, k)), last = [...a].reverse().findIndex((x) => x != null), li = last < 0 ? -1 : 2 - last;
      const change = a[0] != null && li > 0 ? a[li] - a[0] : null;
      const vals = li >= 0 ? SRC.map((s) => g[`${s}_${CP[li][0]}`]).filter((x) => x > 0) : [], spread = vals.length > 1 ? Math.max(...vals) - Math.min(...vals) : 0;
      return { g, a, li, change, spread };
    });
    const done = rows.filter((r) => r.change != null), mean = done.length ? done.reduce((s, r) => s + r.change, 0) / done.length : null;
    const note = (r) => r.a[0] == null ? "Add the start ratings." : r.change == null ? "Add the next checkpoint." : r.spread >= 3 ? "Sources disagree. Talk about why." : r.change >= 2 ? "Clear progress." : r.change > 0 ? "Some progress." : "No progress yet.";
    const cell = (x) => x == null ? "Not rated" : num(x, 1);
    const blocks = [
      headline("Average change on rated goals", mean == null ? "Not enough ratings" : `${mean >= 0 ? "+" : ""}${num(mean, 1).s} points`, mean == null ? "Add start ratings and at least one later checkpoint to see change." : `${done.length} of ${rows.length} goals have a start and a later rating.`),
      table("Progress by goal (average of the sources rated)", ["Goal", "Start", "Week 6", "Week 12", "Change", "Note"], rows.map((r) => [r.g.goal, cell(r.a[0]), cell(r.a[1]), cell(r.a[2]), r.change == null ? "n/a" : num(r.change, 1), note(r)])),
    ];
    if (rows.some((r) => r.spread >= 3)) blocks.push(callout("For some goals the person, manager and coach rate progress three or more points apart. This is useful: ask each what they have seen that the others may not.", "warn"));
    blocks.push(list("At each checkpoint", ["Rate each goal before you talk, then compare ratings.", "Ask the manager for one example of what they have seen.", "Agree what to keep doing and what to change."]));
    return { blocks, summary: mean == null ? "Not yet rated" : `${num(mean, 1).s} points average change` };
  },
};
