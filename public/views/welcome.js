import { h, mount } from "../dom.js";
import { api, explain } from "../api.js";
import { auth } from "../auth.js";
import { notice } from "../components.js";

const OPTIONS = [
  { v: "hr", label: "HR, L&D or talent professional", note: "Full access to the tools your plan includes." },
  { v: "coach", label: "Coach or consultant working with HR and L&D teams", note: "Full access to the tools your plan includes." },
  { v: "other", label: "Something else", note: "Psyche is built for HR and L&D work. You can use the free scan, but plans and paid tools are not available for this choice." },
];

export async function welcomePage(main, navigate, onSaved) {
  const me = await api.get("/api/me"), msg = h("div", { role: "status" });
  let pick = me.role || null;
  const save = h("button", { type: "submit", class: "btn", disabled: pick ? null : "" }, "Continue");
  const form = h("form", { class: "stack", onsubmit: async (e) => {
    e.preventDefault(); if (!pick) return; save.disabled = true;
    try {
      await api.put("/api/me/role", { role: pick });
      try { await auth().session.getToken({ skipCache: true }); } catch {}
      onSaved(pick); navigate("/dashboard", true);
    } catch (err) { mount(msg, notice(explain(err), true)); save.disabled = false; }
  } },
    h("fieldset", { class: "stack" }, h("legend", {}, "Which describes you best?"),
      OPTIONS.map((o) => h("label", { class: "choice" }, h("input", { type: "radio", name: "role", value: o.v, checked: pick === o.v ? "" : null, onchange: () => { pick = o.v; save.disabled = false; } }),
        h("span", {}, h("strong", {}, o.label), h("span", { class: "muted small", style: "display:block" }, o.note))))),
    msg, h("div", { class: "actions" }, save));
  mount(main, h("div", { class: "stack", style: "--gap:1.5rem" }, h("h1", {}, "Welcome to Psyche"),
    h("p", { class: "lede" }, "Psyche is built only for HR, L&D and coaching professionals. One quick question so we show you the right tools."), form));
  return "Welcome";
}
