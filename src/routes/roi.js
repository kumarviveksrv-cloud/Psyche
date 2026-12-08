import { json } from "../lib/http.js";
import { validate, compute } from "../tools/roi/engine.js";

const T = "Calculator_Runs";
const MAX_RUNS = 50;

const headline = (o) => (o.mode === "phillips" ? { roiPct: o.roiPct, net: o.net, currency: o.currency } : { returnOnExpectations: o.returnOnExpectations });

// Stateless: validates and calculates, nothing is stored.
export function calculate({ body }) {
  const v = validate(body);
  if (v.error) return json({ error: v.error }, 400);
  return json({ outputs: compute(v.value) });
}

// Saves only what the person chose to save. Outputs are recomputed on the server; nothing computed by the browser is trusted.
// Free preview: one benefit and one total cost in, headline only out. Nothing is stored; detail, saving and export need a plan.
export function preview({ body }) {
  const b = body || {};
  const v = validate({
    mode: "phillips",
    program: { name: b.name || "Programme", participants: b.participants, currency: b.currency },
    costs: { other: b.totalCost },
    benefits: [{ name: "Benefit", annualUnits: b.annualUnits, unitValue: b.unitValue, isolation: b.isolation, confidence: b.confidence }],
  });
  if (v.error) return json({ error: v.error }, 400);
  const o = compute(v.value);
  return json({ currency: o.currency, roiPct: o.roiPct, net: o.net, bcr: o.bcr, verdict: o.verdict });
}

export async function save({ db, userId, body }) {
  const v = validate(body);
  if (v.error) return json({ error: v.error }, 400);
  const prior = await db.list(T, { where: { clerk_user_id: userId, tool: "roi" }, max: MAX_RUNS + 1 });
  if (prior.length >= MAX_RUNS) return json({ error: "limit_reached" }, 429);
  const outputs = compute(v.value);
  const id = crypto.randomUUID();
  await db.create(T, { run_id: id, clerk_user_id: userId, tool: "roi", inputs_json: JSON.stringify(v.value), outputs_json: JSON.stringify(outputs) });
  return json({ id, outputs });
}

export async function list({ db, userId }) {
  const rows = await db.list(T, { where: { clerk_user_id: userId, tool: "roi" }, sort: [{ field: "created_at", direction: "desc" }], max: MAX_RUNS });
  const runs = [];
  for (const r of rows) {
    try {
      const inputs = JSON.parse(r.fields.inputs_json), outputs = JSON.parse(r.fields.outputs_json);
      runs.push({ id: r.fields.run_id, name: inputs.program.name, mode: inputs.mode, createdAt: r.fields.created_at, ...headline(outputs) });
    } catch { /* skip a malformed row rather than failing the list */ }
  }
  return json({ runs });
}

export async function get({ db, userId, id }) {
  const rows = await db.list(T, { where: { clerk_user_id: userId, tool: "roi", run_id: id }, max: 1 });
  if (!rows.length) return json({ error: "not_found" }, 404);
  const v = validate(JSON.parse(rows[0].fields.inputs_json));
  if (v.error) return json({ error: "not_found" }, 404);
  return json({ id, createdAt: rows[0].fields.created_at, inputs: v.value, outputs: compute(v.value) });
}
