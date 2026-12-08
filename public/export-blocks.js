// Excel export for declarative calculators: a Results sheet built from the result blocks (numbers stay numbers)
// and an Inputs sheet built from the form schema. These are values, not live formulas.
const safe = (t, n) => String(t || "").replace(/&/g, " and ").replace(/[^\p{L}\p{N} ._-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, n);
export function fileName(name, tool) {
  const a = safe(name, 50), t = safe(tool, 40);
  return `${a && a !== t ? `${a} ${t}` : t || "Results"}.xlsx`;
}

const cell = (X, v) => {
  if (v && typeof v === "object" && "n" in v) return { t: "n", v: v.n, z: /%$/.test(v.s) ? '0.0"%"' : "#,##0.##" };
  return { t: "s", v: String(v ?? "") };
};

export function buildWorkbook(XLSX, def, inputs, outputs) {
  const wb = XLSX.utils.book_new(), put = (ws, r, c, cl) => { ws[XLSX.utils.encode_cell({ r, c })] = cl; };
  const res = {}; let r = 0, maxC = 0;
  put(res, r++, 0, { t: "s", v: def.name });
  r++;
  for (const b of outputs.blocks) {
    if (b.type === "headline") { put(res, r, 0, { t: "s", v: b.label }); put(res, r++, 1, { t: "s", v: b.value }); if (b.text) put(res, r++, 0, { t: "s", v: b.text }); }
    else if (b.type === "facts") b.items.forEach((f) => { put(res, r, 0, { t: "s", v: f.label }); put(res, r++, 1, cell(XLSX, f.value)); });
    else if (b.type === "table") {
      if (b.title) put(res, r++, 0, { t: "s", v: b.title });
      b.columns.forEach((c, i) => put(res, r, i, { t: "s", v: c })); r++; maxC = Math.max(maxC, b.columns.length - 1);
      b.rows.forEach((row) => { row.forEach((v, i) => put(res, r, i, cell(XLSX, v))); r++; });
      if (b.note) put(res, r++, 0, { t: "s", v: b.note });
    } else if (b.type === "heatmap") {
      if (b.title) put(res, r++, 0, { t: "s", v: b.title });
      b.columns.forEach((c, i) => put(res, r, i + 1, { t: "s", v: c })); r++; maxC = Math.max(maxC, b.columns.length);
      b.rows.forEach((row) => { put(res, r, 0, { t: "s", v: row.label }); row.values.forEach((v, i) => put(res, r, i + 1, { t: "n", v })); r++; });
    } else if (b.type === "list") { put(res, r++, 0, { t: "s", v: b.title }); b.items.forEach((t) => put(res, r++, 0, { t: "s", v: `- ${t}` })); }
    else put(res, r++, 0, { t: "s", v: b.text });
    r++;
  }
  res["!ref"] = XLSX.utils.encode_range({ r: 0, c: 0 }, { r, c: Math.max(maxC, 1) });
  res["!cols"] = [{ wch: 36 }, { wch: 22 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 22 }, { wch: 60 }];
  XLSX.utils.book_append_sheet(wb, res, "Results");

  const inp = {}; let q = 0;
  const show = (f, v) => (f.type === "check" ? (v ? "Yes" : "No") : f.type === "select" ? (f.options.find((o) => o.v === v)?.l ?? String(v)) : v);
  const putVal = (f, v) => put(inp, q++, 1, f.type === "number" ? { t: "n", v } : { t: "s", v: String(show(f, v) ?? "") });
  put(inp, q++, 0, { t: "s", v: "Inputs" }); q++;
  for (const sec of def.form.sections) {
    if (sec.fields) { put(inp, q++, 0, { t: "s", v: sec.title }); sec.fields.forEach((f) => { put(inp, q, 0, { t: "s", v: f.label }); const at = q; putVal(f, inputs[f.key]); q = at + 1; }); q++; }
    if (sec.list) {
      put(inp, q++, 0, { t: "s", v: sec.title });
      const L = sec.list; L.fields.forEach((f, i) => put(inp, q, i, { t: "s", v: f.label })); q++;
      for (const row of inputs[L.key]) { L.fields.forEach((f, i) => put(inp, q, i, f.type === "number" ? { t: "n", v: row[f.key] } : { t: "s", v: String(show(f, row[f.key]) ?? "") })); q++; }
      q++;
    }
  }
  inp["!ref"] = XLSX.utils.encode_range({ r: 0, c: 0 }, { r: q, c: 8 });
  inp["!cols"] = [{ wch: 36 }, { wch: 22 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, inp, "Inputs");
  return wb;
}
