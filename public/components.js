import { h } from "./dom.js";

const pos = (score) => 3 + (score / 100) * 94; // percent along the track, inset so end markers are not clipped

// Five-point scale between two poles. value 1..5. onChange(n).
export function scale({ name, stem, low, high, value, onChange }) {
  const labels = [`Strongly: ${low}`, `Leaning: ${low}`, "In between", `Leaning: ${high}`, `Strongly: ${high}`];
  return h("fieldset", { class: "scale" },
    h("legend", {}, stem),
    h("div", { class: "poles" }, h("span", {}, low), h("span", {}, high)),
    h("div", { class: "nodes" }, [1, 2, 3, 4, 5].map((n) =>
      h("label", { class: "node" },
        h("input", { type: "radio", name, value: n, checked: value === n, "aria-label": labels[n - 1], onchange: () => onChange(n) }),
        h("span", { class: "dot", "aria-hidden": "true" })))));
}

const MARK_NAME = { home: "at home", work: "at work", others: "colleagues" };

// marks: [{kind: home|work|others, score 0..100}], first mark is where the animation starts.
export function track({ title, marks, low, high, animate = true }) {
  const scores = marks.map((m) => m.score);
  const lo = pos(Math.min(...scores)), hi = pos(Math.max(...scores));
  const span = h("span", { class: "span" });
  const els = marks.map((m) => h("span", { class: `mark ${m.kind}` }));
  const el = h("div", { class: `track${animate ? " animate" : ""}` }, h("span", { class: "axis" }), span, els);
  const place = (final) => {
    span.style.left = `${final ? lo : pos(scores[0])}%`;
    span.style.width = `${final ? hi - lo : 0}%`;
    els.forEach((m, i) => { m.style.left = `${pos(final ? marks[i].score : scores[0])}%`; });
  };
  place(!animate);
  if (animate) requestAnimationFrame(() => requestAnimationFrame(() => place(true)));
  const description = `${title}: ${marks.map((m) => `${MARK_NAME[m.kind]} ${m.score} out of 100`).join(", ")}. Low end: ${low}. High end: ${high}.`;
  return h("div", { class: "track-wrap", role: "img", "aria-label": description },
    el, h("div", { class: "poles small", "aria-hidden": "true" }, h("span", {}, low), h("span", {}, high)));
}

export function legend(kinds) {
  const text = { home: "At home", work: "At work", others: "Colleagues" };
  return h("p", { class: "legend" }, kinds.map((k) => h("span", {}, h("span", { class: `mark ${k}`, "aria-hidden": "true" }), text[k])));
}

export const chip = (text, tone = "") => h("span", { class: `chip ${tone}` }, text);
export const notice = (text, error = false) => h("p", { class: `notice${error ? " error" : ""}`, role: error ? "alert" : "status" }, text);
export const link = (href, text, cls = "") => h("a", { href, class: cls, "data-link": "" }, text);
export const button = (text, opts = {}) => h("button", { type: "button", class: `btn ${opts.secondary ? "secondary" : ""}`, ...opts.attrs, onclick: opts.onclick }, text);
