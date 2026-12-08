import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { notice, link } from "../components.js";
import { scenarioStep } from "./derailment.js";

// Free previews. Both are stateless: nothing is saved, and the result is deliberately partial.

const upsell = (lines) => h("section", { class: "section" },
  h("h2", {}, "What the full tool adds"),
  h("ul", { class: "points" }, lines.map((l) => h("li", {}, l))),
  h("div", { class: "actions" }, link("/pricing", "See plans", "btn"), link("/dashboard", "Back to dashboard", "btn secondary")));

export async function derailmentPreviewPage(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let q;
  try { q = await api.get("/api/tools/derailment/teaser/questions"); }
  catch (e) { if (e instanceof ApiError) { mount(root, notice(explain(e), true)); return "Shadow Map preview"; } throw e; }
  const answers = {}, total = q.scenarios.length;
  const show = (n) => {
    if (n > total) return finish();
    mount(root, h("div", { class: "stack" },
      n === 1 ? h("div", { class: "stack" }, h("h1", {}, "Shadow Map preview"), h("p", { class: "lede" }, q.instruction), h("p", { class: "muted small read" }, `${total} of the ${q.total} scenarios, about 4 minutes. Nothing is saved.`)) : null,
      scenarioStep(q.scenarios[n - 1], n, total, answers[q.scenarios[n - 1].id], (a) => { answers[q.scenarios[n - 1].id] = a; show(n + 1); }, () => show(n - 1))));
    window.scrollTo({ top: 0 });
  };
  async function finish() {
    mount(root, h("p", { class: "muted" }, "One moment..."));
    let r;
    try { r = await api.post("/api/tools/derailment/teaser", { scenarios: answers }); }
    catch (e) { mount(root, h("div", { class: "stack" }, notice(e instanceof ApiError ? explain(e) : "That didn't work. Try again.", true), link("/derailment/preview", "Start again", "btn secondary"))); return; }
    mount(root, h("div", { class: "stack", style: "--gap:1.5rem" },
      h("h1", {}, "Your early read"),
      h("p", { class: "lede" }, r.lean.clear ? `Your answers lean most towards one blind spot: ${r.lean.name}.` : `Your answers are fairly even. If one pattern leads, it is ${r.lean.name}.`),
      h("p", { class: "muted read" }, `This is based on ${r.answered} of ${r.total} scenarios, so treat it as a first look. It is a self-report of patterns in your own answers, not a verdict on how you manage.`),
      upsell(["All 12 scenarios and a ranked view of all eight blind spots.", "4 short questions about your last 30 days, which sharpen the read.", "For your strongest pattern: why it happens, what it risks, a 30, 60 and 90 day plan and words you can use.", "Your report saved, so you can retake it and compare."])));
    window.scrollTo({ top: 0 });
  }
  show(1);
  return "Shadow Map preview";
}

const CUR = ["INR", "USD", "EUR", "GBP"];
const toNum = (s) => { const t = String(s ?? "").replace(/[, ]/g, ""); return t === "" || !Number.isFinite(Number(t)) ? NaN : Number(t); };

export async function roiPreviewPage(root) {
  const S = { name: "", participants: "", currency: "INR", totalCost: "", annualUnits: "", unitValue: "", isolation: "", confidence: "" };
  const msg = h("div", { "aria-live": "polite" }), out = h("div", {});
  const field = (key, label, hint, text) => {
    const id = `p-${key}`;
    const el = h("input", { id, type: "text", inputmode: text ? "text" : "decimal", autocomplete: "off", maxlength: text ? 80 : 20 });
    el.value = S[key]; el.addEventListener("input", () => { S[key] = el.value; });
    return h("div", { class: "fld" }, h("label", { for: id, class: "field" }, label, hint ? h("span", { class: "hint" }, hint) : null), el);
  };
  const cur = h("select", { id: "p-currency" }, CUR.map((c) => h("option", { value: c }, c)));
  cur.addEventListener("change", () => { S.currency = cur.value; });
  const submit = h("button", { type: "button", class: "btn" }, "Show my ROI");
  submit.addEventListener("click", async () => {
    mount(msg, h("span", {}));
    const body = { name: S.name || "Programme", participants: toNum(S.participants), currency: S.currency, totalCost: toNum(S.totalCost), annualUnits: toNum(S.annualUnits), unitValue: toNum(S.unitValue), isolation: toNum(S.isolation), confidence: toNum(S.confidence) };
    if (Object.entries(body).some(([k, v]) => k !== "name" && k !== "currency" && !Number.isFinite(v))) { mount(msg, notice("Fill in every number. Use digits only.", true)); return; }
    submit.disabled = true;
    try {
      const r = await api.post("/api/tools/roi/preview", body);
      const money = (n) => new Intl.NumberFormat(undefined, { style: "currency", currency: r.currency, maximumFractionDigits: 0 }).format(n);
      mount(out, h("div", { class: "stack", style: "--gap:1.25rem" },
        h("h2", {}, "Your headline"),
        h("p", { class: "lede" }, r.roiPct == null ? r.verdict : `ROI ${r.roiPct}%. Net benefit ${money(r.net)}, benefit-cost ratio ${r.bcr}.`),
        h("p", { class: "muted read" }, r.verdict),
        upsell(["Itemised costs, including participant time, and up to five benefits.", "Payback in months and a break-even cushion or shortfall.", "Kirkpatrick levels 1 to 4 and Return on Expectations.", "Save each run, compare programmes and export to Excel."])));
    } catch (e) { mount(msg, notice(e instanceof ApiError && e.status === 400 ? "Check the numbers: participants must be a whole number, and isolation and confidence run from 0 to 100." : e instanceof ApiError ? explain(e) : "That didn't work. Try again.", true)); }
    finally { submit.disabled = false; }
  });
  mount(root, h("div", { class: "stack", style: "--gap:1.5rem" },
    h("h1", {}, "Training ROI preview"),
    h("p", { class: "lede" }, "Enter one total cost and one benefit to see the headline return on a programme."),
    h("p", { class: "muted small read" }, "Isolation is the share of the benefit that came from the training and not from other factors. Confidence is how sure you are of the estimate. Nothing is saved."),
    field("name", "Programme name", "", true), field("participants", "Participants", "Whole number"),
    h("div", { class: "fld" }, h("label", { for: "p-currency", class: "field" }, "Currency"), cur),
    field("totalCost", "Total programme cost", "Everything you spent, including participant time"),
    field("annualUnits", "Benefit units per year", "For example, escalations avoided"), field("unitValue", "Value of one unit", "In the currency above"),
    field("isolation", "Isolation, 0 to 100", "Share caused by the training"), field("confidence", "Confidence, 0 to 100", ""),
    h("div", { class: "actions" }, submit), msg, out));
  return "Training ROI preview";
}
