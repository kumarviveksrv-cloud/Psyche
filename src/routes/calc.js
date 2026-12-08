import { validateForm } from "../lib/fields.js";
import { json } from "../lib/http.js";
import { EXAMPLES } from "../tools/calc/registry.js";

const T = "Calculator_Runs";
const MAX_RUNS = 50;
const nameOf = (def, inputs) => inputs.name || def.name;

export const info = ({ def }) => json({ key: def.key, name: def.name, tagline: def.tagline, noSave: !!def.noSave, intro: def.intro, form: def.form, example: EXAMPLES[def.key] || null });

// Stateless: validates and calculates, nothing is stored.
export function calculate({ def, body }) {
  const v = validateForm(def.form, body);
  if (v.error) return json({ error: v.error }, 400);
  return json({ outputs: def.compute(v.value) });
}

// Saves only what the person chose to save. Outputs are recomputed on the server.
export async function save({ db, userId, def, body }) {
  if (def.noSave) return json({ error: "not_saveable" }, 400);
  const v = validateForm(def.form, body);
  if (v.error) return json({ error: v.error }, 400);
  const prior = await db.list(T, { where: { clerk_user_id: userId, tool: def.store }, max: MAX_RUNS + 1 });
  if (prior.length >= MAX_RUNS) return json({ error: "limit_reached" }, 429);
  const outputs = def.compute(v.value), id = crypto.randomUUID();
  await db.create(T, { run_id: id, clerk_user_id: userId, tool: def.store, inputs_json: JSON.stringify(v.value), outputs_json: JSON.stringify({ summary: outputs.summary }) });
  return json({ id, outputs });
}

export async function list({ db, userId, def }) {
  const rows = await db.list(T, { where: { clerk_user_id: userId, tool: def.store }, sort: [{ field: "created_at", direction: "desc" }], max: MAX_RUNS });
  const runs = [];
  for (const r of rows) {
    try { const inputs = JSON.parse(r.fields.inputs_json), o = JSON.parse(r.fields.outputs_json); runs.push({ id: r.fields.run_id, name: nameOf(def, inputs), summary: o.summary || "", createdAt: r.fields.created_at }); } catch { /* skip malformed row */ }
  }
  return json({ runs });
}

export async function get({ db, userId, def, id }) {
  const rows = await db.list(T, { where: { clerk_user_id: userId, tool: def.store, run_id: id }, max: 1 });
  if (!rows.length) return json({ error: "not_found" }, 404);
  const v = validateForm(def.form, JSON.parse(rows[0].fields.inputs_json));
  if (v.error) return json({ error: "not_found" }, 404);
  return json({ id, createdAt: rows[0].fields.created_at, inputs: v.value, outputs: def.compute(v.value) });
}
