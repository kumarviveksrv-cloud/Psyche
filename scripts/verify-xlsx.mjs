// Verifies the Excel export: every formula must recalculate (in LibreOffice) to the value the server engine computes.
// Usage: XLSX_DIR=/path/with/node_modules node scripts/verify-xlsx.mjs   (needs xlsx@0.18.5, soffice and python3 with openpyxl)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compute } from "../src/tools/roi/engine.js";
import { buildWorkbook } from "../public/export-xlsx.js";

const XLSX = createRequire(join(process.env.XLSX_DIR || process.cwd(), "x.js"))("xlsx");
const dir = mkdtempSync(join(tmpdir(), "roi-xlsx-"));

const cases = {
  phillips: { mode: "phillips", program: { name: "Frontline coaching", participants: 20, currency: "INR" },
    costs: { design: 100000, delivery: 200000, materials: 20000, technology: 30000, facilities: 50000, evaluation: 20000, other: 0, participantHours: 16, hourlyCost: 500 },
    benefits: [{ name: "Fewer escalations", annualUnits: 1000, unitValue: 2000, isolation: 50, confidence: 80 }, { name: "Less rework", annualUnits: 400, unitValue: 1500, isolation: 60, confidence: 70 }], intangibles: ["Morale"] },
  phillipsLoss: { mode: "phillips", program: { name: "Loss", participants: 5, currency: "USD" },
    costs: { design: 5000, delivery: 9000, materials: 0, technology: 0, facilities: 0, evaluation: 0, other: 0, participantHours: 8, hourlyCost: 40 },
    benefits: [{ name: "Fewer errors", annualUnits: 100, unitValue: 50, isolation: 40, confidence: 70 }], intangibles: [] },
  kirkpatrick: { mode: "kirkpatrick", program: { name: "Kirk", participants: 20, currency: "INR" }, expectation: "Fewer escalations", investment: 580000,
    l1: { satisfaction: 4.5, relevance: 4 }, l2: { pre: 50, post: 80, max: 100 },
    l3: [{ name: "One-to-ones", applying: 60, target: 80 }, { name: "Feedback", applying: 90, target: 80 }],
    l4: [{ name: "Escalations", unit: "count", baseline: 40, target: 20, actual: 28 }, { name: "Rework", unit: "%", baseline: 10, target: 5, actual: 4 }] },
};

let bad = 0;
for (const [name, input] of Object.entries(cases)) {
  const outputs = compute(input);
  const wb = buildWorkbook(XLSX, input, outputs);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const formulas = [];
  for (const [addr, cell] of Object.entries(ws)) if (addr[0] !== "!" && cell.f) { formulas.push({ addr, cached: cell.v }); delete cell.v; } // force a real recalculation
  const src = join(dir, `${name}.xlsx`);
  XLSX.writeFile(wb, src);
  execFileSync("soffice", ["--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", join(dir, "out"), src], { stdio: "ignore" });
  writeFileSync(join(dir, `${name}.json`), JSON.stringify(formulas));
  const py = `import openpyxl,json,sys\nwb=openpyxl.load_workbook(sys.argv[1],data_only=True);ws=wb.active\nprint(json.dumps({f['addr']:ws[f['addr']].value for f in json.load(open(sys.argv[2]))}))`;
  const got = JSON.parse(execFileSync("python3", ["-c", py, join(dir, "out", `${name}.xlsx`), join(dir, `${name}.json`)]).toString());
  for (const f of formulas) {
    const g = got[f.addr], e = f.cached;
    const ok = typeof e === "number" ? typeof g === "number" && Math.abs(g - e) <= 0.011 : String(g ?? "") === String(e ?? "");
    if (!ok) { bad++; console.log(`MISMATCH ${name} ${f.addr}: excel=${g} engine=${e}`); }
  }
  console.log(`${name}: ${formulas.length} formulas checked`);
}
if (bad) { console.log(`${bad} mismatches`); process.exit(1); }
console.log("All formulas agree with the engine.");
