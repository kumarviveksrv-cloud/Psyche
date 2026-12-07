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
    h("h2", { id: "demo-title" }, "Try one of the eight questions"),
    q("home", "In conversations with family and friends, I tend to..."),
    q("work", "In meetings at work, I tend to..."),
    out);
}

export function landing(root) {
  mount(root,
    h("div", { class: "stack", style: "--gap:1.5rem" },
      h("h1", { class: "read" }, "You are probably not the same person at home and at work. See how different."),
      h("p", { class: "lede" }, "Mirror compares how you describe yourself in both places, then shows how your colleagues see you. It takes about ten minutes."),
      h("div", { class: "actions" }, link("/sign-up", "Create your account", "btn"), link("/sign-in", "Sign in", "btn secondary"))),
    demo());
  return "Virorah Psyche";
}
