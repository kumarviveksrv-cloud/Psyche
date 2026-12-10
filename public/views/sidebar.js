import { h, mount } from "../dom.js";
import { TOOLS, GROUPS, allowed, PLAN_LABEL } from "../catalog.js";

// Mirror and the Shadow Map have their own pages and are not in the catalog.
const FIXED = [
  { group: "Assess", href: "/mirror", name: "Mirror", plan: "free" },
  { group: "Assess", href: "/derailment", name: "Manager Shadow Map", plan: "essential" },
];
// Locked tools with a free preview open their own page; every other locked tool goes to the plans page.
const HAS_PREVIEW = new Set(["/derailment", "/tools/roi"]);
const TIER = { essential: "Ess", professional: "Pro", team: "Team" };

const opened = new Set(); // groups the person opened by hand; kept between pages

export function drawSidebar(el, { path, me, signOut }) {
  const items = [...FIXED, ...TOOLS];
  const active = (t) => path === t.href || path.startsWith(t.href + "/");
  const link = (t) => {
    const ok = allowed(me?.plan, t.plan);
    const href = ok || HAS_PREVIEW.has(t.href) ? t.href : "/pricing";
    return h("a", { href, class: "side-link", "data-link": "", ...(active(t) ? { "aria-current": "page" } : {}), ...(ok ? {} : { title: `Needs the ${PLAN_LABEL[t.plan] || t.plan}` }) },
      h("span", {}, t.name), ok ? null : h("span", { class: "tier", "aria-label": `${PLAN_LABEL[t.plan]} needed` }, TIER[t.plan]));
  };
  const groups = GROUPS.map((g) => {
    const list = items.filter((t) => t.group === g);
    const d = h("details", { class: "side-group" }, h("summary", {}, g), h("nav", { "aria-label": g }, list.map(link)));
    if (opened.has(g) || list.some(active)) d.open = true;
    d.addEventListener("toggle", () => { if (d.open) opened.add(g); else opened.delete(g); });
    return d;
  });
  const home = h("a", { href: "/dashboard", class: "side-link", "data-link": "", ...(path === "/dashboard" ? { "aria-current": "page" } : {}) }, "Home");
  const out = h("button", { type: "button", class: "side-link" }, "Sign out");
  out.addEventListener("click", signOut);
  const planName = me?.plan && me.plan !== "free" ? PLAN_LABEL[me.plan] : "Free plan";
  mount(el,
    h("a", { href: "/dashboard", class: "wordmark", "data-link": "" }, "Virorah Psyche"),
    h("nav", { "aria-label": "Main" }, home),
    groups,
    h("div", { class: "side-foot" },
      h("div", { class: "side-plan" }, h("span", { class: "chip good" }, planName)),
      h("a", { href: "/pricing", class: "side-link", "data-link": "", ...(path === "/pricing" ? { "aria-current": "page" } : {}) }, "Plans"),
      h("a", { href: "/help", class: "side-link", "data-link": "", ...(path === "/help" ? { "aria-current": "page" } : {}) }, "Help"),
      h("a", { href: "/account", class: "side-link", "data-link": "", ...(path === "/account" ? { "aria-current": "page" } : {}) }, "Account"),
      out));
}
