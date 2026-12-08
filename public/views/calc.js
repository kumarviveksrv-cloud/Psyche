import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { chip, notice, link } from "../components.js";

const PLAN_NAME = { essential: "Essential", professional: "Professional", team: "Team" };
const base = (key) => `/tools/calc/${key}`;
const when = (iso) => { const d = new Date(iso); return iso && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""; };
const parse = (v) => { const t = String(v ?? "").replace(/,/g, "").trim(); if (t === "") return null; const n = Number(t); return Number.isFinite(n) ? n : NaN; };
const str = (v) => (v == null ? "" : String(v));

// Form state is strings (what inputs hold). toBody converts to the typed body the API expects, or returns a message naming the field.
function blankRow(fields) { return Object.fromEntries(fields.map((f) => [f.key, f.type === "check" ? false : f.type === "select" ? str(f.default ?? "") : ""])); }
function initState(form) {
  const S = {};
  for (const sec of form.sections) {
    if (sec.fields) for (const f of sec.fields) S[f.key] = f.type === "check" ? false : f.type === "select" ? (f.default != null ? str(f.default) : "") : f.default != null ? str(f.default) : "";
    if (sec.list) S[sec.list.key] = [blankRow(sec.list.fields)];
  }
  return S;
}
function fromInputs(form, inputs) {
  const S = {};
  const conv = (f, v) => (f.type === "check" ? !!v : str(v));
  for (const sec of form.sections) {
    if (sec.fields) for (const f of sec.fields) S[f.key] = conv(f, inputs[f.key]);
    if (sec.list) S[sec.list.key] = inputs[sec.list.key].map((row) => Object.fromEntries(sec.list.fields.map((f) => [f.key, conv(f, row[f.key])])));
  }
  return S;
}
function typed(f, raw, label) {
  if (f.type === "check") return !!raw;
  if (f.type === "number") { const n = parse(raw); if (Number.isNaN(n)) throw new Error(`${label} must be a number.`); if (n === null) { if (f.required) throw new Error(`Enter ${label.toLowerCase()}.`); return undefined; } return n; }
  if (f.type === "select") { const o = f.options.find((x) => String(x.v) === raw); if (!o) { if (f.required) throw new Error(`Choose ${label.toLowerCase()}.`); return undefined; } return o.v; }
  const t = String(raw ?? "").trim(); if (!t && f.required) throw new Error(`Enter ${label.toLowerCase()}.`); return t;
}
function toBody(form, S) {
  try {
    const body = {};
    for (const sec of form.sections) {
      if (sec.fields) for (const f of sec.fields) { const v = typed(f, S[f.key], f.label); if (v !== undefined) body[f.key] = v; }
      if (sec.list) body[sec.list.key] = S[sec.list.key].map((row, i) => { const o = {}; for (const f of sec.list.fields) { const v = typed(f, row[f.key], `${f.label} for ${sec.list.title.toLowerCase()} ${i + 1}`); if (v !== undefined) o[f.key] = v; } return o; });
    }
    return { body };
  } catch (e) { return { error: e.message }; }
}

function gate(e) {
  return h("div", { class: "stack" }, h("h1", {}, e.data?.name || "This tool"), h("p", { class: "lede" }, `This tool is part of the ${PLAN_NAME[e.data?.required] || "a paid"} plan.`),
    h("p", { class: "muted" }, "Plans open soon."), h("div", { class: "actions" }, link("/dashboard", "Back to dashboard", "btn secondary")));
}

function fieldEl(f, get, set, onChange) {
  const id = `f-${Math.random().toString(36).slice(2, 8)}`;
  if (f.type === "check") {
    const box = h("input", { id, type: "checkbox" }); box.checked = !!get();
    box.addEventListener("change", () => { set(box.checked); onChange(); });
    return h("div", { class: "fld check" }, h("label", { for: id, class: "checkrow" }, box, h("span", {}, f.label)));
  }
  const labelEl = h("label", { for: id, class: "field" }, f.label, f.hint ? h("span", { class: "hint" }, f.hint) : null);
  let el;
  if (f.type === "select") {
    el = h("select", { id }, (f.required ? [h("option", { value: "" }, "Choose")] : []).concat(f.options.map((o) => h("option", { value: String(o.v) }, o.l))));
    el.value = get();
    el.addEventListener("change", () => { set(el.value); onChange(); });
  } else {
    el = f.type === "area" ? h("textarea", { id, rows: "3", maxlength: String(f.len || 600) }) : h("input", { id, type: "text", inputmode: f.type === "number" ? "decimal" : "text", autocomplete: "off", maxlength: String(f.len || 80) });
    el.value = get();
    el.addEventListener("input", () => { set(el.value); onChange(); });
  }
  return h("div", { class: "fld" }, labelEl, el);
}

const cellText = (v) => (v && typeof v === "object" && "s" in v ? v.s : String(v ?? ""));
const isNum = (v) => v && typeof v === "object" && "n" in v;

function blocksView(blocks) {
  return h("div", { class: "stack", style: "--gap:1.5rem" }, blocks.map((b) => {
    if (b.type === "headline") return h("section", {}, h("p", { class: "muted" }, b.label), h("p", { class: "bignum" }, b.value), b.text ? h("p", { class: "read" }, b.text) : null);
    if (b.type === "facts") return h("dl", { class: "facts" }, b.items.map((f) => h("div", {}, h("dt", {}, f.label), h("dd", {}, cellText(f.value)))));
    if (b.type === "table") return h("section", { class: "section" }, b.title ? h("h2", {}, b.title) : null,
      h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, b.columns.map((c) => h("th", { scope: "col" }, c)))), h("tbody", {}, b.rows.map((row) => h("tr", {}, row.map((v) => h("td", { class: isNum(v) ? "num" : "" }, cellText(v))))))),
      b.note ? h("p", { class: "muted small read" }, b.note) : null);
    if (b.type === "heatmap") return h("section", { class: "section" }, b.title ? h("h2", {}, b.title) : null,
      h("div", { class: "hm-wrap" }, h("table", { class: "tbl hm" }, h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), b.columns.map((c) => h("th", { scope: "col" }, c)))),
        h("tbody", {}, b.rows.map((r) => h("tr", {}, h("th", { scope: "row" }, r.label), r.values.map((v) => h("td", { class: `hm-cell hm-${Math.min(v, b.max)}` }, v === 0 ? "0" : `-${v}`))))),
        b.footer ? h("tfoot", {}, h("tr", {}, b.footer.map((t, i) => h(i ? "td" : "th", { class: i ? "num" : "" }, t)))) : null)),
      h("p", { class: "muted small" }, "0 means no gap. A larger number means more levels short of what the work needs."));
    if (b.type === "list") return h("section", { class: "section" }, h("h2", {}, b.title), h("ul", { class: "plain" }, b.items.map((t) => h("li", {}, t))));
    if (b.type === "callout") return h("p", { class: `notice${b.tone === "warn" ? " error" : ""}` }, b.text);
    return h("section", { class: "section" }, b.title ? h("h2", {}, b.title) : null, h("p", { class: "read" }, b.text));
  }));
}

export async function calcPage(root, navigate, key) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let def;
  try { def = await api.get(`/api/tools/calc/${key}/info`); }
  catch (e) {
    if (e instanceof ApiError && e.status === 403) { mount(root, gate(e)); return "Upgrade needed"; }
    if (e instanceof ApiError && e.status === 404) return "/dashboard";
    throw e;
  }
  let S = initState(def.form), outputs = null, sent = null, savedId = null;
  const form = h("div", { class: "stack", style: "--gap:1.75rem" }), msg = h("div", { "aria-live": "polite" }), results = h("div", { class: "print-area" }), actions = h("div", { class: "actions no-print" }), runsBox = h("div", {});
  const stale = () => { if (outputs) { results.classList.add("is-stale"); mount(msg, notice("You changed an input. Calculate again to refresh the results.")); actions.querySelectorAll("button").forEach((b) => { b.disabled = true; }); } };

  function drawForm() {
    const secs = def.form.sections.map((sec) => {
      const kids = [];
      if (sec.fields) kids.push(h("div", { class: "grid" }, sec.fields.map((f) => fieldEl(f, () => S[f.key], (v) => (S[f.key] = v), stale))));
      if (sec.list) {
        const L = sec.list, rows = S[L.key];
        rows.forEach((row, i) => kids.push(h("div", { class: "rowset" }, h("p", { class: "small muted" }, `${L.title} ${i + 1}`),
          h("div", { class: "grid" }, L.fields.map((f) => fieldEl(f, () => row[f.key], (v) => (row[f.key] = v), stale))),
          rows.length > (L.min ?? 1) ? h("button", { type: "button", class: "linkbtn", onclick: () => { rows.splice(i, 1); drawForm(); stale(); } }, "Remove") : null)));
        if (rows.length < L.max) kids.push(h("button", { type: "button", class: "btn secondary", onclick: () => { rows.push(blankRow(L.fields)); drawForm(); stale(); } }, L.addLabel || "Add another"));
      }
      return h("fieldset", { class: "grp" }, h("legend", {}, sec.title), sec.hint ? h("p", { class: "muted small read" }, sec.hint) : null, kids);
    });
    mount(form, secs, h("div", { class: "actions no-print" },
      h("button", { type: "button", class: "btn", onclick: calculate }, "Calculate"),
      def.example ? h("button", { type: "button", class: "btn secondary", onclick: () => { S = fromInputs(def.form, def.example); outputs = null; mount(results); mount(msg); mount(actions); drawForm(); } }, "Try an example") : null));
  }

  async function calculate() {
    mount(msg);
    const r = toBody(def.form, S);
    if (r.error) { mount(msg, notice(r.error, true)); return; }
    try { const res = await api.post(`/api/tools/calc/${key}/calculate`, r.body); sent = r.body; outputs = res.outputs; savedId = null; show(); }
    catch (e) { mount(msg, notice(e.code === "invalid_input" ? "Some values were not accepted. Check the numbers and try again." : explain(e), true)); }
  }

  function show() {
    results.classList.remove("is-stale"); mount(msg);
    mount(results, h("div", { class: "print-only print-head" }, h("p", {}, def.name), h("p", { class: "small" }, new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }))), blocksView(outputs.blocks));
    const saveBtn = h("button", { type: "button", class: "btn", onclick: save }, savedId ? "Saved" : "Save this run"); if (savedId) saveBtn.disabled = true;
    mount(actions, ...(def.noSave ? [] : [saveBtn]), h("button", { type: "button", class: "btn secondary", onclick: exportXlsx }, "Download Excel"), h("button", { type: "button", class: "btn secondary", onclick: () => window.print() }, "Save as PDF"), h("span", { class: "muted small" }, "PDF: choose Save as PDF in the print window."));
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function save() {
    try { const res = await api.post(`/api/tools/calc/${key}/runs`, sent); savedId = res.id; show(); await loadRuns(); mount(msg, notice("Saved. You can open it again from your saved runs below.")); }
    catch (e) { mount(msg, notice(e.code === "limit_reached" ? "You have 50 saved runs, which is the limit. Open and reuse an earlier one." : explain(e), true)); }
  }

  async function exportXlsx() {
    try {
      const [{ loadXlsx }, { buildWorkbook, fileName }] = await Promise.all([import("../xlsx-loader.js"), import("../export-blocks.js")]);
      const XLSX = await loadXlsx();
      XLSX.writeFile(buildWorkbook(XLSX, def, sent, outputs), fileName(sent.name || def.name, def.name));
    } catch { mount(msg, notice("The Excel file could not be created. Check your connection and try again.", true)); }
  }

  async function loadRuns() {
    try {
      const { runs } = await api.get(`/api/tools/calc/${key}/runs`);
      mount(runsBox, runs.length ? h("section", { class: "section no-print" }, h("h2", {}, "Saved runs"), h("ul", { class: "invites" }, runs.map((r) => h("li", {}, h("span", {}, link(`${base(key)}?run=${r.id}`, r.name)), h("span", { class: "muted" }, [r.summary, when(r.createdAt)].filter(Boolean).join(" · ")))))) : null);
    } catch { mount(runsBox); }
  }

  mount(root, h("div", { class: "stack", style: "--gap:1.5rem" }, h("div", { class: "no-print stack" }, h("h1", {}, def.name), h("p", { class: "lede" }, def.tagline), h("p", { class: "read muted" }, def.intro)), form, msg, results, actions, runsBox));
  drawForm();
  const runId = new URLSearchParams(location.search).get("run");
  if (runId) {
    try { const run = await api.get(`/api/tools/calc/${key}/runs/${encodeURIComponent(runId)}`); S = fromInputs(def.form, run.inputs); sent = run.inputs; outputs = run.outputs; savedId = run.id; drawForm(); show(); }
    catch (e) { mount(msg, notice(e instanceof ApiError && e.status === 404 ? "That saved run could not be found." : explain(e), true)); }
  }
  if (!def.noSave) await loadRuns();
  return def.name;
}
