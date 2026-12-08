import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { chip, notice, link } from "../components.js";

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
const COSTS = [["design", "Design and development"], ["delivery", "Delivery and facilitation"], ["materials", "Materials"], ["technology", "Technology and platform"], ["facilities", "Facilities and travel"], ["evaluation", "Evaluation"], ["other", "Other costs"]];
const LEVEL_NAME = { l1: "Level 1: Reaction", l2: "Level 2: Learning", l3: "Level 3: Behaviour", l4: "Level 4: Results" };
const STATUS = { strong: ["Strong", "good"], adequate: ["Adequate", ""], weak: ["Weak", "watch"], unknown: ["No data", ""] };

const blank = () => ({
  mode: "phillips",
  program: { name: "", participants: "", currency: "INR" },
  costs: { design: "", delivery: "", materials: "", technology: "", facilities: "", evaluation: "", other: "", participantHours: "", hourlyCost: "" },
  benefits: [{ name: "", annualUnits: "", unitValue: "", isolation: "", confidence: "" }],
  intangibles: "",
  expectation: "", investment: "",
  l1: { satisfaction: "", relevance: "" }, l2: { pre: "", post: "", max: "100" },
  l3: [{ name: "", applying: "", target: "" }],
  l4: [{ name: "", unit: "", baseline: "", target: "", actual: "" }],
});

const example = (mode) => ({
  ...blank(), mode,
  program: { name: "Frontline manager coaching", participants: "20", currency: "INR" },
  costs: { design: "100000", delivery: "200000", materials: "20000", technology: "30000", facilities: "50000", evaluation: "20000", other: "", participantHours: "16", hourlyCost: "500" },
  benefits: [{ name: "Fewer customer escalations", annualUnits: "1000", unitValue: "2000", isolation: "50", confidence: "80" }, { name: "Less rework", annualUnits: "400", unitValue: "1500", isolation: "60", confidence: "70" }],
  intangibles: "Stronger team morale\nBetter manager retention",
  expectation: "Fewer escalations reaching senior leaders", investment: "",
  l1: { satisfaction: "4.5", relevance: "4" }, l2: { pre: "50", post: "80", max: "100" },
  l3: [{ name: "Holds weekly one-to-ones", applying: "60", target: "80" }, { name: "Gives specific feedback", applying: "90", target: "80" }],
  l4: [{ name: "Escalations per month", unit: "count", baseline: "40", target: "20", actual: "28" }],
});

const toStr = (v) => (v == null ? "" : String(v));
function fromInputs(i) {
  const s = blank();
  s.mode = i.mode; s.program = { name: i.program.name, participants: toStr(i.program.participants), currency: i.program.currency };
  if (i.mode === "phillips") {
    for (const k of Object.keys(s.costs)) s.costs[k] = i.costs[k] ? toStr(i.costs[k]) : "";
    s.benefits = i.benefits.map((b) => ({ name: b.name, annualUnits: toStr(b.annualUnits), unitValue: toStr(b.unitValue), isolation: toStr(b.isolation), confidence: toStr(b.confidence) }));
    s.intangibles = (i.intangibles || []).join("\n");
  } else {
    s.expectation = i.expectation || ""; s.investment = toStr(i.investment);
    s.l1 = { satisfaction: toStr(i.l1.satisfaction), relevance: toStr(i.l1.relevance) };
    s.l2 = { pre: toStr(i.l2.pre), post: toStr(i.l2.post), max: toStr(i.l2.max) };
    s.l3 = i.l3.map((b) => ({ name: b.name, applying: toStr(b.applying), target: toStr(b.target) }));
    s.l4 = i.l4.map((o) => ({ name: o.name, unit: o.unit, baseline: toStr(o.baseline), target: toStr(o.target), actual: toStr(o.actual) }));
  }
  return s;
}

const parse = (v) => { const t = String(v ?? "").replace(/,/g, "").trim(); if (t === "") return null; const n = Number(t); return Number.isFinite(n) ? n : NaN; };

// Turns the form state into the API input. Returns { input } or { error } with a message that names the field.
function toInput(S) {
  const need = (label, v) => { const n = parse(v); if (n === null || Number.isNaN(n)) throw new Error(`Enter a number for ${label}.`); return n; };
  const opt = (label, v) => { const n = parse(v); if (Number.isNaN(n)) throw new Error(`${label} must be a number.`); return n ?? 0; };
  try {
    if (!S.program.name.trim()) throw new Error("Enter a programme name.");
    const program = { name: S.program.name.trim(), participants: need("participants", S.program.participants), currency: S.program.currency };
    if (S.mode === "phillips") {
      const costs = {};
      for (const [k, label] of COSTS) costs[k] = opt(label, S.costs[k]);
      costs.participantHours = opt("hours per participant", S.costs.participantHours); costs.hourlyCost = opt("hourly cost", S.costs.hourlyCost);
      const benefits = S.benefits.map((b, i) => {
        if (!b.name.trim()) throw new Error(`Name benefit ${i + 1}.`);
        return { name: b.name.trim(), annualUnits: need(`units for benefit ${i + 1}`, b.annualUnits), unitValue: need(`value per unit for benefit ${i + 1}`, b.unitValue), isolation: need(`isolation for benefit ${i + 1}`, b.isolation), confidence: need(`confidence for benefit ${i + 1}`, b.confidence) };
      });
      return { input: { mode: "phillips", program, costs, benefits, intangibles: S.intangibles.split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 5) } };
    }
    const l3 = S.l3.map((b, i) => { if (!b.name.trim()) throw new Error(`Name behaviour ${i + 1}.`); return { name: b.name.trim(), applying: need(`% applying for behaviour ${i + 1}`, b.applying), target: need(`target % for behaviour ${i + 1}`, b.target) }; });
    const l4 = S.l4.map((o, i) => { if (!o.name.trim()) throw new Error(`Name outcome ${i + 1}.`); return { name: o.name.trim(), unit: o.unit.trim(), baseline: need(`baseline for outcome ${i + 1}`, o.baseline), target: need(`target for outcome ${i + 1}`, o.target), actual: need(`actual for outcome ${i + 1}`, o.actual) }; });
    const inv = parse(S.investment);
    if (Number.isNaN(inv)) throw new Error("Investment must be a number.");
    return { input: { mode: "kirkpatrick", program, expectation: S.expectation.trim(), investment: inv, l1: { satisfaction: need("satisfaction", S.l1.satisfaction), relevance: need("relevance", S.l1.relevance) }, l2: { pre: need("pre-test score", S.l2.pre), post: need("post-test score", S.l2.post), max: need("maximum score", S.l2.max) }, l3, l4 } };
  } catch (e) { return { error: e.message }; }
}

const fmt = (cur, n) => (n == null ? "n/a" : new Intl.NumberFormat(cur === "INR" ? "en-IN" : "en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n));
const num = (n, d = 1) => (n == null ? "n/a" : new Intl.NumberFormat(undefined, { maximumFractionDigits: d }).format(n));
const when = (iso) => { const d = new Date(iso); return iso && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""; };

export async function roiPage(root, navigate) {
  const params = new URLSearchParams(location.search);
  let S = blank(), outputs = null, input = null, savedId = null;
  const form = h("div", { class: "stack", style: "--gap:1.75rem" });
  const msg = h("div", { "aria-live": "polite" }), results = h("div", { class: "print-area" }), runsBox = h("div", {});
  const actions = h("div", { class: "actions no-print" });

  const field = (label, hint, get, set, opts = {}) => {
    const id = `f-${Math.random().toString(36).slice(2, 8)}`;
    const el = opts.area ? h("textarea", { id, rows: "3", maxlength: opts.max }) : h("input", { id, type: "text", inputmode: opts.text ? "text" : "decimal", autocomplete: "off", maxlength: opts.max });
    el.value = get() ?? "";
    el.addEventListener("input", () => { set(el.value); stale(); });
    return h("div", { class: "fld" }, h("label", { for: id, class: "field" }, label, hint ? h("span", { class: "hint" }, hint) : null), el);
  };
  const select = (label, opts, get, set) => {
    const id = `f-${Math.random().toString(36).slice(2, 8)}`;
    const el = h("select", { id }, opts.map((o) => h("option", { value: o }, o)));
    el.value = get(); el.addEventListener("change", () => { set(el.value); stale(); });
    return h("div", { class: "fld" }, h("label", { for: id, class: "field" }, label), el);
  };
  const group = (title, hint, ...kids) => h("fieldset", { class: "grp" }, h("legend", {}, title), hint ? h("p", { class: "muted small read" }, hint) : null, h("div", { class: "grid" }, kids));
  const rowsBlock = (title, hint, list, max, make, blankRow, addLabel) =>
    h("fieldset", { class: "grp" }, h("legend", {}, title), hint ? h("p", { class: "muted small read" }, hint) : null,
      list.map((row, i) => h("div", { class: "rowset" }, h("p", { class: "small muted" }, `${title.split(":")[0]} ${i + 1}`), h("div", { class: "grid" }, make(row)),
        list.length > 1 ? h("button", { type: "button", class: "linkbtn", onclick: () => { list.splice(i, 1); draw(); } }, "Remove") : null)),
      list.length < max ? h("button", { type: "button", class: "btn secondary", onclick: () => { list.push(blankRow()); draw(); } }, addLabel) : null);

  function stale() { if (outputs) { results.classList.add("is-stale"); mount(msg, notice("You changed an input. Calculate again to refresh the results.")); setBusy(true); } }
  function setBusy(v) { actions.querySelectorAll("button").forEach((b) => { b.disabled = v; }); }

  function draw() {
    const toggle = h("div", { class: "seg", role: "radiogroup", "aria-label": "Method" }, [["phillips", "Phillips ROI", "Money in, money out: a return on investment."], ["kirkpatrick", "Kirkpatrick evaluation", "Evidence at four levels against what stakeholders expected."]].map(([v, t, d]) => {
      const input = h("input", { type: "radio", name: "mode", value: v, "aria-label": t }); input.checked = S.mode === v;
      input.addEventListener("change", () => { S.mode = v; outputs = null; mount(results); mount(msg); mount(actions); draw(); });
      return h("label", { class: "segopt" }, input, h("span", { class: "segtxt" }, h("strong", {}, t), h("span", { class: "small" }, d)));
    }));
    const P = group("Programme", null,
      field("Programme name", null, () => S.program.name, (v) => (S.program.name = v), { text: true, max: 80 }),
      field("Participants", "How many people took part", () => S.program.participants, (v) => (S.program.participants = v)),
      select("Currency", CURRENCIES, () => S.program.currency, (v) => (S.program.currency = v)));
    let body;
    if (S.mode === "phillips") {
      body = [
        group("Costs", "Include everything the programme cost. Leave a line blank if it does not apply.", COSTS.map(([k, l]) => field(l, null, () => S.costs[k], (v) => (S.costs[k] = v))),
          field("Hours per participant", "Time each person spent away from work", () => S.costs.participantHours, (v) => (S.costs.participantHours = v)),
          field("Hourly cost of a participant", "Salary plus benefits per hour", () => S.costs.hourlyCost, (v) => (S.costs.hourlyCost = v))),
        rowsBlock("Benefit: results you can put a money value on", "Count first-year benefits only. Isolation is the share of the improvement you can credit to this programme, after other causes such as new tools or the market. Confidence is how sure you are of your estimate. Both lower the benefit, which keeps the result credible.", S.benefits, 5, (b) => [
          field("What improved", null, () => b.name, (v) => (b.name = v), { text: true, max: 80 }),
          field("Units improved in total, over 12 months", "For example 1,000 fewer errors", () => b.annualUnits, (v) => (b.annualUnits = v)),
          field("Money value of one unit", null, () => b.unitValue, (v) => (b.unitValue = v)),
          field("Isolation (%)", "Share credited to the programme, 0 to 100", () => b.isolation, (v) => (b.isolation = v)),
          field("Confidence (%)", "How sure you are, 0 to 100", () => b.confidence, (v) => (b.confidence = v))], () => ({ name: "", annualUnits: "", unitValue: "", isolation: "", confidence: "" }), "Add another benefit"),
        group("Benefits you will not put a money value on", "Optional. One per line, up to 5. They are listed in the report and not counted in the ROI.", field("Intangible benefits", null, () => S.intangibles, (v) => (S.intangibles = v), { area: true, max: 700 })),
      ];
    } else {
      body = [
        group("What stakeholders expected", "Kirkpatrick starts from the expectation, then collects evidence at each level.", field("The expectation, in one sentence", null, () => S.expectation, (v) => (S.expectation = v), { area: true, max: 300 }), field("Total investment (optional)", "Shown in the report for context", () => S.investment, (v) => (S.investment = v))),
        group("Level 1: Reaction", "Average ratings from participants, on a 1 to 5 scale.", field("Satisfaction (1 to 5)", null, () => S.l1.satisfaction, (v) => (S.l1.satisfaction = v)), field("Relevance to my job (1 to 5)", null, () => S.l1.relevance, (v) => (S.l1.relevance = v))),
        group("Level 2: Learning", "Average assessment scores before and after.", field("Average pre-test score", null, () => S.l2.pre, (v) => (S.l2.pre = v)), field("Average post-test score", null, () => S.l2.post, (v) => (S.l2.post = v)), field("Maximum possible score", null, () => S.l2.max, (v) => (S.l2.max = v))),
        rowsBlock("Behaviour: what people should do differently", "Observed on the job, ideally by managers, after the programme. Up to 4.", S.l3, 4, (b) => [
          field("Critical behaviour", null, () => b.name, (v) => (b.name = v), { text: true, max: 80 }), field("Participants applying it (%)", null, () => b.applying, (v) => (b.applying = v)), field("Target (%)", "What you were aiming for", () => b.target, (v) => (b.target = v))], () => ({ name: "", applying: "", target: "" }), "Add a behaviour"),
        rowsBlock("Outcome: results the business cares about", "Use the same unit for baseline, target and actual. Targets can go down (fewer errors) or up. Up to 4.", S.l4, 4, (o) => [
          field("Outcome", null, () => o.name, (v) => (o.name = v), { text: true, max: 80 }), field("Unit", "For example count or %", () => o.unit, (v) => (o.unit = v), { text: true, max: 30 }),
          field("Baseline", "Before the programme", () => o.baseline, (v) => (o.baseline = v)), field("Target", null, () => o.target, (v) => (o.target = v)), field("Actual", "Now", () => o.actual, (v) => (o.actual = v))], () => ({ name: "", unit: "", baseline: "", target: "", actual: "" }), "Add an outcome"),
      ];
    }
    mount(form, toggle, P, body,
      h("div", { class: "actions no-print" }, h("button", { type: "button", class: "btn", onclick: calculate }, "Calculate"), h("button", { type: "button", class: "btn secondary", onclick: () => { S = example(S.mode); outputs = null; mount(results); mount(msg); mount(actions); draw(); } }, "Try an example")));
  }

  async function calculate() {
    mount(msg);
    const r = toInput(S);
    if (r.error) { mount(msg, notice(r.error, true)); return; }
    try { const res = await api.post("/api/tools/roi/calculate", r.input); input = r.input; outputs = res.outputs; savedId = null; showResults(); }
    catch (e) { mount(msg, notice(e.code === "invalid_input" ? "Some values were not accepted. Check the numbers and try again." : explain(e), true)); }
  }

  function showResults() {
    results.classList.remove("is-stale"); mount(msg);
    mount(results, h("div", { class: "print-only print-head" }, h("p", {}, `${input.program.name}`), h("p", { class: "small" }, `${input.mode === "phillips" ? "Phillips ROI" : "Kirkpatrick evaluation"} · ${new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}`)), outputs.mode === "phillips" ? phillips(outputs) : kirk(outputs));
    const saveBtn = h("button", { type: "button", class: "btn", onclick: save }, savedId ? "Saved" : "Save this run");
    if (savedId) saveBtn.disabled = true;
    mount(actions, saveBtn,
      h("button", { type: "button", class: "btn secondary", onclick: exportXlsx }, "Download Excel"),
      h("button", { type: "button", class: "btn secondary", onclick: () => window.print() }, "Save as PDF"),
      h("span", { class: "muted small" }, "PDF: choose Save as PDF in the print window."));
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function save() {
    try { const res = await api.post("/api/tools/roi/runs", input); savedId = res.id; showResults(); await loadRuns(); mount(msg, notice("Saved. You can open it again from your saved runs below.")); }
    catch (e) { mount(msg, notice(e.code === "limit_reached" ? "You have 50 saved runs, which is the limit. Open and reuse an earlier one." : explain(e), true)); }
  }

  async function exportXlsx() {
    try {
      const [{ loadXlsx }, { buildWorkbook, fileName }] = await Promise.all([import("../xlsx-loader.js"), import("../export-xlsx.js")]);
      const XLSX = await loadXlsx();
      XLSX.writeFile(buildWorkbook(XLSX, input, outputs), fileName(input));
    } catch { mount(msg, notice("The Excel file could not be created. Check your connection and try again.", true)); }
  }

  async function loadRuns() {
    try {
      const { runs } = await api.get("/api/tools/roi/runs");
      mount(runsBox, runs.length ? h("section", { class: "section no-print" }, h("h2", {}, "Saved runs"), h("ul", { class: "invites" }, runs.map((r) => h("li", {},
        h("span", {}, link(`/tools/roi?run=${r.id}`, r.name), " ", chip(r.mode === "phillips" ? "Phillips" : "Kirkpatrick")),
        h("span", { class: "muted" }, [r.mode === "phillips" ? (r.roiPct == null ? "ROI n/a" : `ROI ${num(r.roiPct)}%`) : `Expectations ${r.returnOnExpectations}`, when(r.createdAt)].filter(Boolean).join(" · ")))))) : null);
    } catch { mount(runsBox); }
  }

  mount(root, h("div", { class: "stack", style: "--gap:1.5rem" },
    h("div", { class: "no-print stack" }, h("h1", {}, "Training ROI and impact"), h("p", { class: "lede" }, "Build the business case for a learning programme. Use the Phillips method to put a money value on the return, or the Kirkpatrick method to show evidence at four levels against what stakeholders expected. Switch methods any time.")),
    form, msg, results, actions, runsBox));
  draw();
  const runId = params.get("run");
  if (runId) {
    try {
      const run = await api.get(`/api/tools/roi/runs/${encodeURIComponent(runId)}`);
      S = fromInputs(run.inputs); input = run.inputs; outputs = run.outputs; savedId = run.id; draw(); showResults();
    } catch (e) { mount(msg, notice(e instanceof ApiError && e.status === 404 ? "That saved run could not be found." : explain(e), true)); }
  }
  await loadRuns();
  return "Training ROI";
}

const th = (...c) => h("tr", {}, c.map((t) => h("th", { scope: "col" }, t)));
const td = (...c) => h("tr", {}, c.map((t, i) => h("td", { class: i ? "num" : "" }, t)));

function phillips(o) {
  const cur = o.currency;
  return h("div", { class: "stack", style: "--gap:1.5rem" },
    h("section", {}, h("p", { class: "muted" }, "Return on investment"), h("p", { class: "bignum" }, o.roiPct == null ? "n/a" : `${num(o.roiPct)}%`), h("p", { class: "read" }, o.verdict),
      h("dl", { class: "facts" },
        h("div", {}, h("dt", {}, "Net benefit"), h("dd", {}, fmt(cur, o.net))),
        h("div", {}, h("dt", {}, "Benefit to cost ratio"), h("dd", {}, o.bcr == null ? "n/a" : `${num(o.bcr, 2)} to 1`)),
        h("div", {}, h("dt", {}, "Payback"), h("dd", {}, o.paybackMonths == null ? "n/a" : `${num(o.paybackMonths)} months`)),
        h("div", {}, h("dt", {}, "Cost per participant"), h("dd", {}, fmt(cur, o.costs.perParticipant)))),
      o.breakEven ? h("p", { class: "muted read" }, o.breakEven.type === "cushion" ? `Benefits could be ${num(o.breakEven.pct)}% lower before the programme stops paying for itself.` : `Benefits would need to be ${num(o.breakEven.pct)}% higher for the programme to pay for itself.`) : null),
    h("section", { class: "section" }, h("h2", {}, "Costs"), h("table", { class: "tbl" }, h("thead", {}, th("Item", "Amount")), h("tbody", {}, o.costs.lines.filter((l) => l.amount > 0).map((l) => td(l.label, fmt(cur, l.amount))), td(h("strong", {}, "Total cost"), h("strong", {}, fmt(cur, o.costs.total)))))),
    h("section", { class: "section" }, h("h2", {}, "Benefits, adjusted"), h("table", { class: "tbl" }, h("thead", {}, th("Benefit", "Gross value", "Isolation", "Confidence", "Adjusted value")), h("tbody", {}, o.benefits.lines.map((b) => td(b.name, fmt(cur, b.gross), `${num(b.isolation)}%`, `${num(b.confidence)}%`, fmt(cur, b.adjusted))), td(h("strong", {}, "Total"), h("strong", {}, fmt(cur, o.benefits.totalGross)), "", "", h("strong", {}, fmt(cur, o.benefits.totalAdjusted)))))),
    o.intangibles.length ? h("section", { class: "section" }, h("h2", {}, "Benefits not counted in the ROI"), h("ul", { class: "plain" }, o.intangibles.map((t) => h("li", {}, t)))) : null,
    h("p", { class: "muted small read" }, "Method: Phillips ROI. Benefits are first-year values, reduced by the share credited to other causes (isolation) and by your confidence in the estimate. ROI % = net benefit ÷ cost × 100. Benefit to cost ratio = adjusted benefits ÷ cost. Payback = cost ÷ monthly adjusted benefit."));
}

function kirk(o) {
  const L = o.levels, cur = o.currency;
  const row = (k, summary) => h("div", { class: "gap" }, h("header", {}, h("h3", {}, LEVEL_NAME[k]), chip(...STATUS[L[k].status])), h("p", { class: "summary" }, summary));
  return h("div", { class: "stack", style: "--gap:1.5rem" },
    h("section", {}, h("p", { class: "muted" }, "Return on expectations"), h("p", { class: "bignum" }, o.returnOnExpectations === "met" ? "Met" : o.returnOnExpectations === "partly met" ? "Partly met" : "Not yet met"),
      o.expectation ? h("p", { class: "read" }, `Expectation: ${o.expectation}`) : null, h("p", { class: "read" }, o.reading),
      o.investment != null ? h("p", { class: "muted" }, `Total investment: ${fmt(cur, o.investment)}`) : null),
    h("section", { class: "section" }, h("h2", {}, "Evidence at each level"),
      row("l1", `Participants rated the programme ${num(L.l1.score)} out of 100 on satisfaction and relevance.`),
      row("l2", `Scores rose by ${num(L.l2.gainPoints)} points. ${L.l2.normalisedGain == null ? "" : `That is ${num(L.l2.normalisedGain)}% of the gain that was possible.`}`),
      h("div", { class: "gap" }, h("header", {}, h("h3", {}, LEVEL_NAME.l3), chip(...STATUS[L.l3.status])), h("table", { class: "tbl" }, h("thead", {}, th("Behaviour", "Applying", "Target", "Attainment")), h("tbody", {}, L.l3.behaviours.map((b) => td(b.name, `${num(b.applying)}%`, `${num(b.target)}%`, `${num(b.attainment)}%`))))),
      h("div", { class: "gap" }, h("header", {}, h("h3", {}, LEVEL_NAME.l4), chip(...STATUS[L.l4.status])), h("table", { class: "tbl" }, h("thead", {}, th("Outcome", "Baseline", "Target", "Actual", "Progress")), h("tbody", {}, L.l4.outcomes.map((x) => td(x.name, `${num(x.baseline)} ${x.unit}`, `${num(x.target)} ${x.unit}`, `${num(x.actual)} ${x.unit}`, `${num(x.progress)}%`)))))),
    h("p", { class: "muted small read" }, "Method: Kirkpatrick four levels, read as a chain from reaction to results. Level 2 shows learning as a share of the gain that was possible. Level 3 compares the share of participants applying each behaviour with your target. Level 4 shows how far each outcome has moved from its baseline towards its target. Results at 100% or more meet the expectation, and 60% or more partly meet it."));
}
