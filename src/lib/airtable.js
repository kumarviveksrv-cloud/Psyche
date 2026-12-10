// Server-side Airtable client. Handlers never write raw formulas: they pass `where` (field -> value, equality only),
// which is escaped here, so user input cannot alter a query.
const esc = (v) => String(v).replace(/[\u0000-\u001f]/g, "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
const term = (field, v) => (typeof v === "number" ? `{${field}}=${v}` : `{${field}}='${esc(v)}'`);
export const formula = (where = {}) => {
  const t = Object.entries(where).map(([f, v]) => term(f, v));
  return t.length === 1 ? t[0] : `AND(${t.join(",")})`;
};

export function airtable(env, f = fetch) {
  const root = `https://api.airtable.com/v0/${env.AIRTABLE_BASE_ID}`;
  async function call(method, path, body) {
    for (let attempt = 0; ; attempt++) {
      const res = await f(`${root}/${path}`, {
        method,
        headers: { authorization: `Bearer ${env.AIRTABLE_TOKEN}`, "content-type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      // 429 means Airtable did not process the request, so retrying is safe even for writes.
      if (res.status === 429 && attempt < 2) { await new Promise((r) => setTimeout(r, 400 * (attempt + 1))); continue; }
      if (res.status === 429) throw new Error("airtable_busy");
      if (!res.ok) throw new Error(`airtable_${res.status}`);
      return res.json();
    }
  }
  const rec = (r) => ({ id: r.id, fields: r.fields || {} });
  return {
    // onDate: { field, date } matches a date field on one calendar day. The date must be YYYY-MM-DD, so nothing else can reach the formula.
    // before: { field, date } matches a date field earlier than that day. nonEmpty: "field" matches rows where a text field is set. Both are validated.
    async list(table, { where, onDate, before, nonEmpty, sort, max = 100 } = {}) {
      const p = new URLSearchParams();
      const parts = [];
      if (where && Object.keys(where).length) parts.push(formula(where));
      if (onDate) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(onDate.date) || !/^[a-z_]+$/.test(onDate.field)) throw new Error("bad_date_filter");
        parts.push(`DATETIME_FORMAT({${onDate.field}},'YYYY-MM-DD')='${onDate.date}'`);
      }
      if (before) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(before.date) || !/^[a-z_]+$/.test(before.field)) throw new Error("bad_date_filter");
        parts.push(`IS_BEFORE({${before.field}},'${before.date}')`);
      }
      if (nonEmpty) {
        if (!/^[a-z_]+$/.test(nonEmpty)) throw new Error("bad_field_filter");
        parts.push(`{${nonEmpty}}!=''`);
      }
      if (parts.length) p.set("filterByFormula", parts.length === 1 ? parts[0] : `AND(${parts.join(",")})`);
      p.set("pageSize", String(Math.min(max, 100)));
      p.set("maxRecords", String(Math.min(max, 100)));
      (sort || []).forEach((s, i) => { p.set(`sort[${i}][field]`, s.field); p.set(`sort[${i}][direction]`, s.direction || "asc"); });
      return (await call("GET", `${encodeURIComponent(table)}?${p}`)).records.map(rec);
    },
    async create(table, fields) { return rec(await call("POST", encodeURIComponent(table), { fields, typecast: true })); },
    // Deletes up to 10 records per request (Airtable's limit). Missing ids are not an error for the caller to handle.
    async remove(table, ids) {
      const q = ids.map((i) => `records[]=${encodeURIComponent(i)}`).join("&");
      if (!q || ids.length > 10) throw new Error("bad_remove");
      await call("DELETE", `${encodeURIComponent(table)}?${q}`);
    },
    async update(table, id, fields) { return rec(await call("PATCH", `${encodeURIComponent(table)}/${id}`, { fields, typecast: true })); },
  };
}
