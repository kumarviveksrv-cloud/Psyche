import { h, mount } from "../dom.js";
import { scale, track, legend, link } from "../components.js";

const LOW = "wait and listen until I have something to add", HIGH = "say what I think straight away";

function demo() {
  const state = {};
  const out = h("div", { class: "demo-out", "aria-live": "polite" });
  const update = () => {
    if (!state.home || !state.work) return mount(out, h("p", { class: "muted" }, "Answer both to see the gap."));
    const gap = (state.work - state.home) * 25;
    const sentence = Math.abs(gap) < 15 ? "Almost the same in both places."
      : gap > 0 ? "You speak up more at work than at home." : "You hold back more at work than at home.";
    mount(out, legend(["home", "work"]), track({ title: "Speaking up", marks: [{ kind: "home", score: (state.home - 1) * 25 }, { kind: "work", score: (state.work - 1) * 25 }], low: LOW, high: HIGH }), h("p", {}, sentence));
  };
  update();
  const q = (key, stem) => scale({ name: `demo-${key}`, stem, low: LOW, high: HIGH, value: null, onChange: (n) => { state[key] = n; update(); } });
  return h("section", { class: "demo", "aria-labelledby": "demo-title" },
    h("h2", { id: "demo-title" }, "Try one Mirror question"),
    q("home", "In conversations with family and friends, I tend to..."),
    q("work", "In meetings at work, I tend to..."),
    out);
}

export function landing(root) {
  mount(root,
    h("div", { class: "stack", style: "--gap:1.5rem" },
      h("h1", { class: "read" }, "Diagnostic tools for HR and L&D professionals."),
      h("p", { class: "lede" }, "Virorah Psyche is built only for HR, L&D and coaching professionals. It gives them structured instruments to open development conversations with managers and leaders. Every report is built from reviewed, rules-based content, and no AI writes it."),
      h("ul", { class: "points" }, h("li", {}, h("strong", {}, "Mirror"), " compares how a leader behaves at home and at work, then adds how colleagues see them."), h("li", {}, h("strong", {}, "The Manager Shadow Map"), " is a 12-scenario diagnostic of eight blind spots that derail managers, with a 30, 60 and 90 day plan.")),
      h("div", { class: "actions" }, link("/sign-up", "Create a free account", "btn"), link("/sign-in", "Sign in", "btn secondary"))),
    demo());
  return "Virorah Psyche";
}
