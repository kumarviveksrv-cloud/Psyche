import { json } from "../lib/http.js";
import { MODULES, BY_KEY } from "../tools/studio/modules.js";

const T = "Coaching_Progress";
const LEN = 1500;
const prefix = (k) => `studio:${k}`;
const clean = (s) => (typeof s === "string" ? s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g, " ").trim().slice(0, LEN) : "");

async function mine(db, userId) {
  const rows = await db.list(T, { where: { clerk_user_id: userId }, max: 100 });
  const out = {};
  for (const r of rows) {
    const k = String(r.fields.module_key || "");
    if (!k.startsWith("studio:") || !BY_KEY[k.slice(7)]) continue;
    try { out[k.slice(7)] = { id: r.id, ...JSON.parse(r.fields.data_json) }; } catch { /* skip malformed row */ }
  }
  return out;
}

export async function overview({ db, userId }) {
  const saved = await mine(db, userId), progress = {};
  for (const [k, v] of Object.entries(saved)) progress[k] = { answers: v.answers || {}, updatedAt: v.updatedAt || null };
  return json({ name: "Self-Coaching Studio", modules: MODULES, progress });
}

// One record per module per person. Answers are only what the person typed; nothing is generated.
export async function saveModule({ db, userId, key, body, now = () => new Date() }) {
  const m = BY_KEY[key];
  if (!m) return json({ error: "not_found" }, 404);
  if (!body || typeof body !== "object" || typeof body.answers !== "object" || !body.answers) return json({ error: "invalid_input" }, 400);
  const answers = {};
  for (const p of m.prompts) answers[p.key] = clean(body.answers[p.key]);
  const data = JSON.stringify({ answers, updatedAt: now().toISOString() });
  const prior = (await db.list(T, { where: { clerk_user_id: userId, module_key: prefix(key) }, max: 1 }))[0];
  if (prior) await db.update(T, prior.id, { data_json: data });
  else await db.create(T, { progress_id: crypto.randomUUID(), clerk_user_id: userId, module_key: prefix(key), data_json: data });
  return json({ ok: true, answers });
}
