import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { chip, notice, link } from "../components.js";

const BAND = { low: ["Low", "good"], moderate: ["Moderate", ""], high: ["High", "watch"] };
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }); } catch { return ""; } };

function gate() {
  return h("div", { class: "stack" },
    h("h1", {}, "The Manager Shadow Map"),
    h("p", { class: "lede" }, "A diagnostic of eight blind spots that derail good managers, with a 30, 60 and 90 day development plan. It is part of the Essential plan."),
    h("p", { class: "muted" }, "Try 6 of the 12 scenarios first, free, to see which blind spot your answers lean towards."),
    h("div", { class: "actions" }, link("/derailment/preview", "Try a preview", "btn"), link("/pricing", "See plans", "btn secondary"), link("/dashboard", "Back to dashboard", "btn secondary")));
}

function intro(prev) {
  return h("div", { class: "stack", style: "--gap:1.5rem" },
    h("h1", {}, "The Manager Shadow Map"),
    h("p", { class: "lede" }, "Eight blind spots quietly derail capable managers. This diagnostic shows which ones your answers lean towards, and what to do about them."),
    h("ul", { class: "points" },
      h("li", {}, h("strong", {}, "12 scenarios"), ". In each, every option is something capable managers do. Pick the one most like you and the one least like you."),
      h("li", {}, h("strong", {}, "4 short questions"), " about the last 30 days."),
      h("li", {}, h("strong", {}, "A report"), " with your strongest pattern, why it happens, what it risks, a 30, 60 and 90 day plan and words you can use.")),
    h("p", { class: "muted small read" }, "It takes about 8 minutes. This is a self-report: it shows patterns in your own answers, not a verdict on how you manage."),
    h("div", { class: "actions" },
      link("/derailment/take", prev ? "Retake" : "Start", "btn"),
      prev ? link("/derailment/report", "View your last report", "btn secondary") : null));
}

// One scenario per screen. Most and least must be different options.
export function scenarioStep(s, n, total, saved, onNext, onBack) {
  const pick = { most: saved?.most || null, least: saved?.least || null };
  const next = h("button", { type: "button", class: "btn", disabled: true }, n === total ? "Continue" : "Next");
  const back = n > 1 ? h("button", { type: "button", class: "btn secondary" }, "Back") : null;
  const rows = s.options.map((o) => {
    const radios = {};
    const mk = (kind, label) => {
      const input = h("input", { type: "radio", name: `${s.id}-${kind}`, value: o.id, "aria-label": `${label}: ${o.text}` });
      input.checked = pick[kind] === o.id;
      input.addEventListener("change", () => {
        pick[kind] = o.id;
        const other = kind === "most" ? "least" : "most";
        if (pick[other] === o.id) { pick[other] = null; radios[other].checked = false; }
        sync();
      });
      radios[kind] = input;
      return h("label", { class: "pill" }, input, h("span", {}, label));
    };
    return h("div", { class: "opt" }, h("p", { class: "opt-text" }, o.text), h("div", { class: "opt-picks" }, mk("most", "Most like me"), mk("least", "Least like me")));
  });
  // Re-sync checked state across rows (clearing the other kind on another row is handled by radio groups).
  const sync = () => { next.disabled = !(pick.most && pick.least); };
  sync();
  next.addEventListener("click", () => onNext({ most: pick.most, least: pick.least }));
  back?.addEventListener("click", () => onBack());
  return h("div", { class: "stack" },
    h("p", { class: "muted small", "aria-live": "polite" }, `Scenario ${n} of ${total}`),
    h("div", { class: "bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(n - 1) }, h("span", { style: `width:${((n - 1) / total) * 100}%` })),
    h("h2", { class: "q" }, s.prompt),
    h("fieldset", { class: "opts" }, h("legend", { class: "visually-hidden" }, s.prompt), rows),
    h("div", { class: "actions" }, back, next));
}

function countStep(items, choices, onSubmit, onBack, msg) {
  const counts = {};
  const submit = h("button", { type: "button", class: "btn", disabled: true }, "See my report");
  const back = h("button", { type: "button", class: "btn secondary" }, "Back");
  const groups = items.map((it) => h("fieldset", { class: "scale" },
    h("legend", {}, it.text),
    h("div", { class: "opt-picks" }, choices.map((c, i) => {
      const input = h("input", { type: "radio", name: it.id, value: String(i), "aria-label": `${c}: ${it.text}` });
      input.addEventListener("change", () => { counts[it.id] = i; submit.disabled = Object.keys(counts).length < items.length; });
      return h("label", { class: "pill" }, input, h("span", {}, c));
    }))));
  submit.addEventListener("click", () => { submit.disabled = true; onSubmit({ ...counts }, () => { submit.disabled = false; }); });
  back.addEventListener("click", onBack);
  return h("div", { class: "stack" },
    h("p", { class: "muted small" }, "Last step"),
    h("h2", { class: "q" }, "Think about the last 30 days"),
    h("p", { class: "muted read" }, "Rough counts are fine. Specific recall is more honest than a rating."),
    groups, msg, h("div", { class: "actions" }, back, submit));
}

export async function takePage(root, go) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let q;
  try { q = await api.get("/api/tools/derailment/questions"); }
  catch (e) { if (e instanceof ApiError && e.status === 403) { mount(root, gate()); return "The Manager Shadow Map"; } throw e; }
  const answers = {};
  const total = q.scenarios.length;
  const msg = h("div", {});
  const show = (n) => {
    if (n > total) return followups();
    mount(root, h("div", { class: "stack" }, n === 1 ? h("p", { class: "lede" }, q.instruction) : null,
      scenarioStep(q.scenarios[n - 1], n, total, answers[q.scenarios[n - 1].id], (a) => { answers[q.scenarios[n - 1].id] = a; show(n + 1); }, () => show(n - 1))));
    window.scrollTo({ top: 0 });
  };
  async function followups() {
    mount(root, h("p", { class: "muted" }, "One moment..."));
    let f;
    try { f = await api.post("/api/tools/derailment/followups", { scenarios: answers }); }
    catch (e) { mount(root, h("div", { class: "stack" }, notice(explain(e), true), h("div", { class: "actions" }, link("/derailment/take", "Start again", "btn")))); return; }
    mount(root, countStep(f.items, f.choices, async (counts, reenable) => {
      mount(msg);
      try { await api.post("/api/tools/derailment/submit", { scenarios: answers, counts }); go("/derailment/report"); }
      catch (e) { mount(msg, notice(e.code === "limit_reached" ? "You have reached the limit of saved sittings. Contact support to reset it." : explain(e), true)); reenable(); }
    }, () => show(total), msg));
    window.scrollTo({ top: 0 });
  }
  show(1);
  return "Shadow Map: questions";
}

const list = (items) => h("ul", { class: "plain" }, items.map((t) => h("li", {}, t)));

function reportView(r, completedAt) {
  const { report: rep, scores } = r;
  const p = rep.primary, [bl, bt] = BAND[p.band] || ["", ""];
  const s = rep.sections;
  return h("div", { class: "stack", style: "--gap:1.5rem" },
    h("div", { class: "actions" }, h("h1", { style: "margin-right:auto" }, "Your Shadow Map"), link("/derailment/take", "Retake", "btn secondary")),
    completedAt ? h("p", { class: "muted small" }, `Completed ${fmtDate(completedAt)}`) : null,
    h("section", { class: "section", style: "border:0;margin-top:0;padding-top:0" },
      h("p", { class: "muted" }, "Your strongest pattern"),
      h("h2", { class: "pattern" }, p.name || "Your strongest pattern", " ", chip(`${bl} pull`, bt)),
      s ? h("div", { class: "stack", style: "--gap:.75rem" }, h("p", { class: "blueprint", style: "font-size:1.3rem" }, s.headline), h("p", { class: "read" }, s.pattern))
        : h("p", { class: "muted read" }, "The full write-up for this pattern is still being prepared.")),
    s ? h("section", { class: "section" }, h("h2", {}, "Why it happens"), list(s.causes)) : null,
    s ? h("section", { class: "section" }, h("h2", {}, "What it risks"), list(s.risks)) : null,
    s ? h("section", { class: "section" }, h("h2", {}, "Your 30, 60 and 90 day plan"),
      [["First 30 days", s.plan.d30], ["Days 31 to 60", s.plan.d60], ["Days 61 to 90", s.plan.d90]].map(([t, items]) => h("div", { class: "gap" }, h("h3", {}, t), list(items)))) : null,
    s ? h("section", { class: "section" }, h("h2", {}, "Words you can use"), h("p", { class: "script read" }, s.script)) : null,
    h("section", { class: "section" }, h("h2", {}, "All eight patterns"),
      h("p", { class: "muted read" }, "How strongly your answers lean towards each pattern. A higher bar is more pull, not a failing grade. Everyone leans somewhere."),
      h("div", { class: "bars" }, rep.all.map((a) => h("div", { class: "barrow" },
        h("span", { class: "barname" }, a.name || a.key),
        h("span", { class: "barline", role: "img", "aria-label": `${a.name}: ${a.score} out of 100, ${a.band}` }, h("span", { class: `fill ${a.band}`, style: `width:${a.score}%` })),
        h("span", { class: "barnum" }, String(a.score)))))),
    h("p", { class: "muted small read" }, "This report reflects your own answers on the day you took it. It is a starting point for reflection and a conversation with a coach or manager, not a performance rating."));
}

export async function reportPage(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let r;
  try { r = await api.get("/api/tools/derailment/latest"); }
  catch (e) {
    if (e instanceof ApiError && e.status === 403) { mount(root, gate()); return "The Manager Shadow Map"; }
    if (e instanceof ApiError && e.status === 404) return "/derailment";
    throw e;
  }
  mount(root, reportView(r, r.completedAt));
  return "Your Shadow Map";
}

export async function derailmentPage(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  try {
    await api.get("/api/tools/derailment/latest");
    mount(root, intro(true));
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) mount(root, gate());
    else if (e instanceof ApiError && e.status === 404) mount(root, intro(false));
    else throw e;
  }
  return "The Manager Shadow Map";
}
