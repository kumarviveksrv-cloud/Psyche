// Builds an Excel workbook with live formulas. Cached values come from the server-side engine, so the file reads correctly
// even in viewers that do not recalculate, and recalculates when someone edits an input.
import { COST_LABELS } from "./roi-labels.js";

const COST_KEYS = ["design", "delivery", "materials", "technology", "facilities", "evaluation", "other"];

export function fileName(input) {
  const base = String(input.program.name || "").replace(/[^\p{L}\p{N} ._-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Training";
  return `${base} ${input.mode === "phillips" ? "Phillips ROI" : "Kirkpatrick evaluation"}.xlsx`;
}

class Sheet {
  constructor(XLSX) { this.X = XLSX; this.ws = {}; this.r = 0; this.maxC = 0; }
  put(addr, cell) { this.ws[addr] = cell; const c = this.X.utils.decode_cell(addr); this.r = Math.max(this.r, c.r + 1); this.maxC = Math.max(this.maxC, c.c); }
  text(addr, v, bold) { this.put(addr, { t: "s", v: String(v), ...(bold ? { s: { font: { bold: true } } } : {}) }); }
  num(addr, v, z = "#,##0.##") { this.put(addr, { t: "n", v, z }); }
  calc(addr, f, v, z = "#,##0.##") {
    this.put(addr, typeof v === "string" || v == null ? { t: "s", f, v: v == null ? "n/a" : v } : { t: "n", f, v, z });
  }
  finish(widths) {
    this.ws["!ref"] = `A1:${this.X.utils.encode_cell({ r: this.r, c: this.maxC })}`;
    this.ws["!cols"] = widths.map((w) => ({ wch: w }));
    return this.ws;
  }
}
const col = (i) => "ABCDEFGHIJ"[i];

function phillipsSheet(X, inp, out) {
  const s = new Sheet(X), cur = inp.program.currency;
  s.text("A1", "Training ROI: Phillips method", true);
  s.text("A2", `Change any value in the shaded input cells and the results recalculate. Amounts in ${cur}.`);
  s.text("A4", "Programme"); s.text("B4", inp.program.name);
  s.text("A5", "Participants"); s.num("B5", inp.program.participants, "#,##0");
  s.text("A6", "Currency"); s.text("B6", cur);
  s.text("A8", "Costs", true);
  COST_KEYS.forEach((k, i) => { s.text(`A${9 + i}`, COST_LABELS[k]); s.num(`B${9 + i}`, inp.costs[k]); });
  s.text("A16", "Hours per participant"); s.num("B16", inp.costs.participantHours);
  s.text("A17", "Hourly cost of a participant"); s.num("B17", inp.costs.hourlyCost);
  s.text("A18", COST_LABELS.participantTime); s.calc("B18", "B5*B16*B17", out.costs.lines.find((l) => l.key === "participantTime").amount);
  s.text("A19", "Total cost", true); s.calc("B19", "SUM(B9:B15)+B18", out.costs.total);
  s.text("A20", "Cost per participant"); s.calc("B20", 'IF(B5>0,B19/B5,"n/a")', out.costs.perParticipant);

  s.text("A22", "Benefits (first year, adjusted)", true);
  ["Benefit", "Units improved over 12 months", "Value per unit", "Gross value", "Isolation (%)", "Confidence (%)", "Adjusted value"].forEach((t, i) => s.text(`${col(i)}23`, t, true));
  inp.benefits.forEach((b, i) => {
    const r = 24 + i, o = out.benefits.lines[i];
    s.text(`A${r}`, b.name); s.num(`B${r}`, b.annualUnits); s.num(`C${r}`, b.unitValue);
    s.calc(`D${r}`, `B${r}*C${r}`, o.gross); s.num(`E${r}`, b.isolation); s.num(`F${r}`, b.confidence);
    s.calc(`G${r}`, `D${r}*E${r}/100*F${r}/100`, o.adjusted);
  });
  const first = 24, last = 23 + inp.benefits.length, t = last + 1;
  s.text(`A${t}`, "Total benefits", true);
  s.calc(`D${t}`, `SUM(D${first}:D${last})`, out.benefits.totalGross); s.calc(`G${t}`, `SUM(G${first}:G${last})`, out.benefits.totalAdjusted);

  const R = t + 2, net = `G${t}-B19`;
  s.text(`A${R}`, "Results", true);
  s.text(`A${R + 1}`, "Net benefit"); s.calc(`B${R + 1}`, net, out.net);
  s.text(`A${R + 2}`, "ROI (%)"); s.calc(`B${R + 2}`, `IF(B19>0,(B${R + 1}/B19)*100,"n/a")`, out.roiPct, "0.0");
  s.text(`A${R + 3}`, "Benefit to cost ratio"); s.calc(`B${R + 3}`, `IF(B19>0,G${t}/B19,"n/a")`, out.bcr, "0.00");
  s.text(`A${R + 4}`, "Payback (months)"); s.calc(`B${R + 4}`, `IF(G${t}>0,B19/(G${t}/12),"n/a")`, out.paybackMonths, "0.0");
  s.text(`A${R + 5}`, "Break-even margin (%)");
  s.calc(`B${R + 5}`, `IF(OR(G${t}<=0,B19<=0),"n/a",IF(B${R + 1}>=0,B${R + 1}/G${t}*100,(B19/G${t}-1)*100))`, out.breakEven ? out.breakEven.pct : null, "0.0");
  const be = out.breakEven ? (out.breakEven.type === "cushion" ? "Benefits can fall by this much before the programme stops paying for itself." : "Benefits must rise by this much for the programme to pay for itself.") : "";
  s.calc(`C${R + 5}`, `IF(ISNUMBER(B${R + 5}),IF(B${R + 1}>=0,"Benefits can fall by this much before the programme stops paying for itself.","Benefits must rise by this much for the programme to pay for itself."),"")`, be);
  let n = R + 7;
  if (out.intangibles.length) { s.text(`A${n}`, "Benefits not counted in the ROI", true); out.intangibles.forEach((x, i) => s.text(`A${n + 1 + i}`, x)); n += out.intangibles.length + 2; }
  s.text(`A${n}`, "Isolation is the share of the improvement credited to the programme. Confidence is how sure you are of the estimate. Both reduce the benefit.");
  return s.finish([34, 26, 16, 16, 14, 16, 18]);
}

function kirkSheet(X, inp, out) {
  const s = new Sheet(X), L = out.levels;
  const st = (v, strong, ok) => `IF(ISNUMBER(${v}),IF(${v}>=${strong},"Strong",IF(${v}>=${ok},"Adequate","Weak")),"No data")`;
  const cap = (x) => (x ? x[0].toUpperCase() + x.slice(1) : "");
  s.text("A1", "Training impact: Kirkpatrick evaluation", true);
  s.text("A2", "Change any input value and the results recalculate.");
  s.text("A4", "Programme"); s.text("B4", inp.program.name);
  s.text("A5", "Participants"); s.num("B5", inp.program.participants, "#,##0");
  s.text("A6", "Expectation"); s.text("B6", inp.expectation || "");
  s.text("A7", "Total investment"); if (inp.investment != null) s.num("B7", inp.investment); else s.text("B7", "Not given");
  s.text("A9", "Level 1: Reaction", true);
  s.text("A10", "Satisfaction (1 to 5)"); s.num("B10", inp.l1.satisfaction);
  s.text("A11", "Relevance (1 to 5)"); s.num("B11", inp.l1.relevance);
  s.text("A12", "Reaction index (0 to 100)"); s.calc("B12", "(B10+B11)/2/5*100", L.l1.score, "0.0");
  s.text("C12", "Status"); s.calc("D12", st("B12", 80, 60), cap(L.l1.status === "unknown" ? "No data" : L.l1.status));
  s.text("A14", "Level 2: Learning", true);
  s.text("A15", "Average pre-test score"); s.num("B15", inp.l2.pre);
  s.text("A16", "Average post-test score"); s.num("B16", inp.l2.post);
  s.text("A17", "Maximum possible score"); s.num("B17", inp.l2.max);
  s.text("A18", "Gain (points)"); s.calc("B18", "B16-B15", L.l2.gainPoints, "0.0");
  s.text("A19", "Share of possible gain achieved (%)"); s.calc("B19", 'IF(B17>B15,B18/(B17-B15)*100,"n/a")', L.l2.normalisedGain, "0.0");
  s.text("C19", "Status"); s.calc("D19", st("B19", 70, 30), cap(L.l2.status === "unknown" ? "No data" : L.l2.status));

  s.text("A21", "Level 3: Behaviour", true);
  ["Behaviour", "Applying (%)", "Target (%)", "Attainment (%)"].forEach((t, i) => s.text(`${col(i)}22`, t, true));
  inp.l3.forEach((b, i) => { const r = 23 + i; s.text(`A${r}`, b.name); s.num(`B${r}`, b.applying); s.num(`C${r}`, b.target); s.calc(`D${r}`, `MIN(B${r}/C${r},1)*100`, L.l3.behaviours[i].attainment, "0.0"); });
  const a3 = 23, z3 = 22 + inp.l3.length, t3 = z3 + 1;
  s.text(`A${t3}`, "Average attainment", true); s.calc(`D${t3}`, `AVERAGE(D${a3}:D${z3})`, L.l3.attainment, "0.0");
  s.text(`E${t3}`, "Status"); s.calc(`F${t3}`, st(`D${t3}`, 90, 60), cap(L.l3.status));

  const h4 = t3 + 2;
  s.text(`A${h4}`, "Level 4: Results", true);
  ["Outcome", "Unit", "Baseline", "Target", "Actual", "Progress (%)"].forEach((t, i) => s.text(`${col(i)}${h4 + 1}`, t, true));
  inp.l4.forEach((o, i) => { const r = h4 + 2 + i; s.text(`A${r}`, o.name); s.text(`B${r}`, o.unit || ""); s.num(`C${r}`, o.baseline); s.num(`D${r}`, o.target); s.num(`E${r}`, o.actual); s.calc(`F${r}`, `(E${r}-C${r})/(D${r}-C${r})*100`, L.l4.outcomes[i].progress, "0.0"); });
  const a4 = h4 + 2, z4 = h4 + 1 + inp.l4.length, t4 = z4 + 1;
  s.text(`A${t4}`, "Average progress", true); s.calc(`F${t4}`, `AVERAGE(F${a4}:F${z4})`, L.l4.progress, "0.0");
  s.text(`G${t4}`, "Status"); s.calc(`H${t4}`, `IF(F${t4}>=100,"Strong",IF(F${t4}>=60,"Adequate","Weak"))`, cap(L.l4.status));

  const r = t4 + 2;
  s.text(`A${r}`, "Return on expectations", true);
  s.calc(`B${r}`, `IF(F${t4}>=100,"Met",IF(F${t4}>=60,"Partly met","Not yet met"))`, cap(out.returnOnExpectations));
  s.text(`A${r + 1}`, "Reading at the time of export"); s.text(`B${r + 1}`, out.reading);
  s.text(`A${r + 3}`, "Level 4 progress of 100% or more meets the expectation, and 60% or more partly meets it.");
  return s.finish([36, 16, 14, 16, 14, 16, 10, 12]);
}

export function buildWorkbook(XLSX, input, outputs) {
  const wb = XLSX.utils.book_new();
  const ws = input.mode === "phillips" ? phillipsSheet(XLSX, input, outputs) : kirkSheet(XLSX, input, outputs);
  XLSX.utils.book_append_sheet(wb, ws, input.mode === "phillips" ? "Phillips ROI" : "Kirkpatrick");
  wb.Workbook = { CalcPr: { fullCalcOnLoad: true } };
  return wb;
}
