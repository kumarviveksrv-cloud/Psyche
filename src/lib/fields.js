// Validates a request body against a declarative form schema, so the same schema drives the screen and the server check.
// Schema: { sections: [{ title, hint, fields: [Field], list?: { key, title, hint, min, max, addLabel, fields: [Field] } }] }
// Field: { key, label, hint?, type: "text"|"number"|"select"|"check"|"area", required?, min?, max?, int?, options?: [{ v, l }], len? }
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const clean = (s, len) => (typeof s === "string" ? s.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, len) : null);

function one(f, v) {
  if (f.type === "check") return typeof v === "boolean" ? { v } : v == null ? { v: false } : { bad: true };
  if (f.type === "number") {
    if (v == null || v === "") return f.required ? { bad: true } : { v: f.default ?? 0 };
    if (typeof v !== "number" || !Number.isFinite(v)) return { bad: true };
    if (f.int && !Number.isInteger(v)) return { bad: true };
    if (v < (f.min ?? 0) || v > (f.max ?? 1e11)) return { bad: true };
    return { v };
  }
  if (f.type === "select") { if (v == null && !f.required) return { v: f.default ?? f.options[0].v }; return f.options.some((o) => o.v === v) ? { v } : { bad: true }; }
  // text and area
  const len = f.len ?? (f.type === "area" ? 600 : 80);
  if (v == null || v === "") return f.required ? { bad: true } : { v: "" };
  if (typeof v !== "string") return { bad: true };
  const out = f.type === "area" ? v.split(/\r?\n/).map((l) => clean(l, len)).filter(Boolean).join("\n").slice(0, len) : clean(v, len);
  return f.required && !out ? { bad: true } : { v: out };
}

function fieldsOf(fields, obj) {
  if (!isObj(obj)) return null;
  const out = {};
  for (const f of fields) { const r = one(f, obj[f.key]); if (r.bad) return null; out[f.key] = r.v; }
  return out;
}

export function validateForm(form, body) {
  if (!isObj(body)) return { error: "invalid_input" };
  const value = {};
  for (const sec of form.sections) {
    if (sec.fields) { const o = fieldsOf(sec.fields, body); if (!o) return { error: "invalid_input" }; Object.assign(value, o); }
    if (sec.list) {
      const L = sec.list, arr = body[L.key];
      if (!Array.isArray(arr) || arr.length < (L.min ?? 1) || arr.length > L.max) return { error: "invalid_input" };
      const rows = arr.map((r) => fieldsOf(L.fields, r));
      if (rows.some((r) => !r)) return { error: "invalid_input" };
      value[L.key] = rows;
    }
  }
  return { value };
}

// Browser-safe description of the form (no server-only keys).
export const publicForm = (form) => form;
