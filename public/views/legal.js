import { h, mount } from "../dom.js";
import { link } from "../components.js";

// Shared layout for the policy pages. A section is [title, parts, after?]; a part is a paragraph or [bold lead, text].
export const EFFECTIVE = "10 December 2026";
export const CONTACT = "info@virorah.com";

const part = (p) => Array.isArray(p) ? h("p", {}, h("strong", {}, p[0] + ". "), p[1]) : h("p", {}, p);

export function legalPage(root, { title, intro, sections }) {
  mount(root, h("div", { class: "stack legal", style: "--gap:2rem" },
    h("h1", {}, title),
    h("p", { class: "muted" }, intro || `Applies from ${EFFECTIVE}. Virorah Private Limited, Gurgaon, India.`),
    sections.map(([t, parts, after]) => h("section", {}, h("div", { class: "stack", style: "--gap:0.75rem" }, h("h2", {}, t), parts.map(part), after ? h("p", { class: "muted" }, after) : null))),
    h("p", {}, link("/dashboard", "Back to Psyche", "btn secondary"))));
  return title;
}
