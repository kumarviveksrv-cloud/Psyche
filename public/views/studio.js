import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { notice, link } from "../components.js";

const base = "/tools/studio";
const filled = (d, m) => m.prompts.filter((p) => (d.progress[m.key]?.answers?.[p.key] || "").trim()).length;

function gate(e) {
  return h("div", { class: "stack" }, h("h1", {}, "Self-Coaching Studio"), h("p", { class: "lede" }, "This tool is part of the Professional plan."), h("p", { class: "muted" }, "Plans open soon."),
    h("div", { class: "actions" }, link("/dashboard", "Back to dashboard", "btn secondary")));
}

function home(d) {
  const done = d.modules.filter((m) => filled(d, m) === m.prompts.length).length;
  return h("div", { class: "stack", style: "--gap:1.5rem" },
    h("h1", {}, d.name), h("p", { class: "lede" }, "Eight short modules of reflection. Answer in your own words, at your own pace."),
    h("p", { class: "read muted" }, "Nothing here is generated or scored. The studio keeps your answers and builds your Personal Leadership Blueprint from the commitment you write in each module."),
    h("ul", { class: "invites" }, d.modules.map((m) => h("li", {}, h("span", {}, link(`${base}/${m.key}`, m.title), h("span", { class: "muted small" }, ` ${filled(d, m)} of ${m.prompts.length} answered`))))),
    h("div", { class: "actions" }, link(`${base}/blueprint`, done ? "Open my blueprint" : "Preview my blueprint", "btn")));
}

function moduleView(d, m, navigate) {
  const saved = d.progress[m.key]?.answers || {}, msg = h("div", { role: "status" });
  const boxes = m.prompts.map((p, i) => { const id = `p-${p.key}`; const ta = h("textarea", { id, rows: p.key === "commit" ? "3" : "4", maxlength: "1500" }); ta.value = saved[p.key] || ""; return h("div", { class: "field" }, h("label", { for: id }, p.q), ta); });
  const save = async () => {
    const answers = Object.fromEntries(m.prompts.map((p) => [p.key, document.getElementById(`p-${p.key}`).value]));
    try { await api.put(`/api/tools/studio/${m.key}`, { answers }); d.progress[m.key] = { answers }; mount(msg, notice("Saved.")); }
    catch (e) { mount(msg, notice(explain(e), true)); }
  };
  const i = d.modules.indexOf(m), next = d.modules[i + 1];
  return h("div", { class: "stack", style: "--gap:1.5rem" }, link(base, "All modules", "muted"), h("h1", {}, `${i + 1}. ${m.title}`), h("p", { class: "lede" }, m.intro),
    h("form", { class: "stack", onsubmit: (e) => { e.preventDefault(); save(); } }, boxes, msg,
      h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Save answers"), next ? link(`${base}/${next.key}`, "Next module", "btn secondary") : link(`${base}/blueprint`, "Open my blueprint", "btn secondary"))));
}

function blueprint(d) {
  const sec = d.modules.map((m) => ({ m, v: (d.progress[m.key]?.answers?.commit || "").trim() }));
  const any = sec.some((s) => s.v);
  return h("div", { class: "stack", style: "--gap:1.5rem" }, h("div", { class: "no-print stack" }, link(base, "All modules", "muted")),
    h("h1", {}, "My Personal Leadership Blueprint"),
    any ? null : notice("Your blueprint is empty. Write a commitment at the end of each module and it will appear here."),
    h("p", { class: "read muted" }, "These are your own words from each module."),
    ...sec.map(({ m, v }) => h("section", { class: "section" }, h("h2", {}, m.title), v ? h("p", { class: "read", style: "white-space:pre-wrap" }, v) : h("p", { class: "muted" }, "Not written yet. ", link(`${base}/${m.key}`, "Open this module")))),
    h("div", { class: "actions no-print" }, h("button", { type: "button", class: "btn secondary", onclick: () => window.print() }, "Save as PDF"), h("span", { class: "muted small" }, "PDF: choose Save as PDF in the print window.")));
}

export async function studioPage(root, navigate, key) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let d;
  try { d = await api.get("/api/tools/studio"); }
  catch (e) {
    if (e instanceof ApiError && e.status === 403) { mount(root, gate(e)); return "Upgrade needed"; }
    mount(root, notice(explain(e), true)); return "Self-Coaching Studio";
  }
  const m = d.modules.find((x) => x.key === key);
  mount(root, key === "blueprint" ? blueprint(d) : m ? moduleView(d, m, navigate) : home(d));
  return key === "blueprint" ? "My Personal Leadership Blueprint" : m ? m.title : d.name;
}
