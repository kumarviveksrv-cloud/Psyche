import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { chip, notice, link } from "../components.js";

const PER_PAGE = 5;
const PLAN_NAME = { essential: "Essential", professional: "Professional", team: "Team" };
const base = (key) => `/tools/survey/${key}`;
const date = (iso) => { const d = new Date(iso); return iso && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : ""; };
const list = (items) => h("ul", { class: "plain" }, items.map((t) => h("li", {}, t)));

function gate(e) {
  const plan = PLAN_NAME[e.data?.required] || "a paid";
  return h("div", { class: "stack" }, h("h1", {}, e.data?.name || "This tool"),
    h("p", { class: "lede" }, `This tool is part of the ${plan} plan.`), h("p", { class: "muted" }, "Plans open soon."),
    h("div", { class: "actions" }, link("/dashboard", "Back to dashboard", "btn secondary")));
}

function intro(def, hasPrev, key, onStart) {
  const ctx = def.contextLabel ? h("input", { id: "ctx", type: "text", maxlength: "80", autocomplete: "off" }) : null;
  return h("div", { class: "stack", style: "--gap:1.5rem" },
    h("h1", {}, def.name), h("p", { class: "lede" }, def.tagline),
    h("p", { class: "read" }, def.intro),
    h("ul", { class: "points" },
      h("li", {}, h("strong", {}, `${def.count} statements`), `, about ${def.minutes} minutes. Rate how far you agree with each.`),
      h("li", {}, h("strong", {}, "A report"), " with a score for each area, what it means and what to do next.")),
    def.perspective ? h("p", { class: "muted read" }, def.perspective) : null,
    ctx ? h("div", { class: "fld" }, h("label", { for: "ctx", class: "field" }, def.contextLabel), ctx) : null,
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", onclick: () => onStart(ctx ? ctx.value.trim() : "") }, hasPrev ? "Retake" : "Start"),
      hasPrev ? link(`${base(key)}/report`, "View your last report", "btn secondary") : null,
      link("/dashboard", "Back to dashboard", "btn secondary")),
    h("p", { class: "muted small read" }, "Your answers and results are private to you."));
}

// Items are interleaved across areas so neighbouring statements are not all about the same thing.
function ordered(def) {
  const out = []; const depth = Math.max(...def.groups.map((g) => g.items.length));
  for (let i = 0; i < depth; i++) for (const g of def.groups) if (g.items[i]) out.push(g.items[i]);
  return out;
}

function likert(item, scale, value, onChange) {
  const labels = scale.labels;
  return h("fieldset", { class: "scale" },
    h("legend", {}, item.text),
    h("div", { class: "poles" }, h("span", {}, labels[0]), h("span", {}, labels[labels.length - 1])),
    h("div", { class: "nodes" }, labels.map((lab, i) => {
      const n = scale.min + i;
      return h("label", { class: "node" },
        h("input", { type: "radio", name: item.id, value: n, checked: value === n, "aria-label": lab, onchange: () => onChange(n) }),
        h("span", { class: "dot", "aria-hidden": "true" }));
    })));
}

function takeView(def, key, context, navigate) {
  const items = ordered(def), pages = Math.ceil(items.length / PER_PAGE), answers = {};
  const root = h("div", {}), msg = h("div", { "aria-live": "polite" });
  let page = 0;
  const show = () => {
    const slice = items.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    const last = page === pages - 1;
    const next = h("button", { type: "button", class: "btn" }, last ? "See results" : "Next");
    const sync = () => { next.disabled = !slice.every((i) => answers[i.id] != null); };
    next.addEventListener("click", async () => {
      if (!last) { page += 1; show(); window.scrollTo({ top: 0 }); return; }
      next.disabled = true; mount(msg);
      try { await api.post(`/api/tools/survey/${key}/submit`, { answers, context }); navigate(`${base(key)}/report`); }
      catch (e) { mount(msg, notice(e.code === "limit_reached" ? "You have reached the limit of saved sittings for this tool. Contact support to reset it." : explain(e), true)); next.disabled = false; }
    });
    const back = page > 0 ? h("button", { type: "button", class: "btn secondary", onclick: () => { page -= 1; show(); window.scrollTo({ top: 0 }); } }, "Back") : null;
    mount(root, h("div", { class: "stack" },
      h("p", { class: "muted small", "aria-live": "polite" }, `Page ${page + 1} of ${pages}`),
      h("div", { class: "bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(pages), "aria-valuenow": String(page) }, h("span", { style: `width:${(page / pages) * 100}%` })),
      slice.map((i) => likert(i, def.scale, answers[i.id], (n) => { answers[i.id] = n; sync(); })),
      msg, h("div", { class: "actions" }, back, next)));
    sync();
  };
  show();
  return root;
}

const BAND_TONE = { low: "watch", mid: "", high: "good" };

function reportView(r, key) {
  const rep = r.report, BL = rep.bandLabels;
  return h("div", { class: "stack print-area", style: "--gap:1.5rem" },
    h("div", { class: "print-only print-head" }, h("p", {}, rep.name), r.context ? h("p", { class: "small" }, r.context) : null),
    h("div", { class: "actions no-print" }, h("h1", { style: "margin-right:auto" }, rep.name),
      h("button", { type: "button", class: "btn secondary", onclick: () => window.print() }, "Save as PDF"),
      link(`${base(key)}/take`, "Retake", "btn secondary")),
    h("p", { class: "muted small" }, [r.context, r.completedAt ? `Completed ${date(r.completedAt)}` : null].filter(Boolean).join(" · ")),
    h("section", {}, h("p", { class: "muted" }, "Overall"), h("p", { class: "bignum" }, String(rep.overall)),
      h("h2", {}, rep.level.name), h("p", { class: "read" }, rep.level.meaning)),
    rep.focus.length ? h("section", { class: "section" }, h("h2", {}, "Where to focus first"),
      rep.focus.map((d) => h("div", { class: "gap" }, h("header", {}, h("h3", {}, d.name), chip(BL[d.band], BAND_TONE[d.band]), h("span", { class: "muted" }, `${d.score} out of 100`)),
        h("p", { class: "summary" }, d.meaning), h("div", { class: "try" }, list(d.actions))))) : h("section", { class: "section" }, h("p", { class: "read" }, "Every area scores as established. Pick the lowest and test it with colleagues, since self-ratings tend to run high.")),
    rep.strengths.length ? h("section", { class: "section" }, h("h2", {}, "Strengths to keep"),
      rep.strengths.map((d) => h("div", { class: "gap" }, h("header", {}, h("h3", {}, d.name), chip(BL[d.band], BAND_TONE[d.band]), h("span", { class: "muted" }, `${d.score} out of 100`)), h("p", { class: "summary" }, d.meaning)))) : null,
    rep.gaps ? h("section", { class: "section" }, h("h2", {}, `${rep.lenses[0] === "stated" ? "Stated versus lived" : "Gaps"}`),
      h("p", { class: "muted read" }, "Each row compares what is said with what actually happens. A larger gap means a bigger difference between the two."),
      h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Area", "Stated", "Lived", "Gap"].map((t) => h("th", { scope: "col" }, t)))),
        h("tbody", {}, rep.gaps.map((g) => h("tr", {}, h("td", {}, g.name), h("td", { class: "num" }, String(g.stated)), h("td", { class: "num" }, String(g.lived)), h("td", { class: "num" }, g.gap > 0 ? `+${g.gap}` : String(g.gap))))))) : null,
    h("section", { class: "section" }, h("h2", {}, "All areas"),
      h("div", { class: "bars" }, rep.dimensions.map((d) => h("div", { class: "barrow" }, h("span", { class: "barname" }, d.name),
        h("span", { class: "barline", role: "img", "aria-label": `${d.name}: ${d.score} out of 100, ${BL[d.band]}` }, h("span", { class: `sfill ${d.band}`, style: `width:${d.score}%` })),
        h("span", { class: "barnum" }, String(d.score)))))),
    h("p", { class: "muted small read" }, rep.method), h("p", { class: "muted small read" }, rep.limits));
}

export async function surveyPage(root, navigate, key, sub) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  if (sub === "report") {
    try { const r = await api.get(`/api/tools/survey/${key}/latest`); mount(root, reportView(r, key)); return r.report.name; }
    catch (e) {
      if (e instanceof ApiError && e.status === 403) { mount(root, gate(e)); return "Upgrade needed"; }
      if (e instanceof ApiError && e.status === 404) return base(key);
      throw e;
    }
  }
  let def;
  try { def = await api.get(`/api/tools/survey/${key}/questions`); }
  catch (e) {
    if (e instanceof ApiError && e.status === 403) { mount(root, gate(e)); return "Upgrade needed"; }
    if (e instanceof ApiError && e.status === 404) return "/dashboard";
    throw e;
  }
  let hasPrev = false;
  try { await api.get(`/api/tools/survey/${key}/latest`); hasPrev = true; } catch (e) { if (!(e instanceof ApiError) || e.status !== 404) throw e; }
  const start = (context) => { sessionStorageSet(key, context); navigate(`${base(key)}/take`); };
  if (sub === "take") { mount(root, takeView(def, key, sessionStorageGet(key), navigate)); return `${def.name}: questions`; }
  mount(root, intro(def, hasPrev, key, start));
  return def.name;
}

// The optional context label is carried from the intro page to the questions in memory for this tab only.
const mem = {};
const sessionStorageSet = (k, v) => { mem[k] = v; };
const sessionStorageGet = (k) => mem[k] || "";
