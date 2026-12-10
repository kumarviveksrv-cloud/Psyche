import { h, mount } from "./dom.js";
import { initAnalytics } from "./analytics.js";
import { initAuth, auth, signedIn } from "./auth.js";
import { api, ApiError, explain } from "./api.js";
import { landing } from "./views/landing.js";
import { authView } from "./views/auth.js";
import { dashboard } from "./views/dashboard.js";
import { mirrorPage, sessionPage } from "./views/mirror.js";
import { respondPage } from "./views/respond.js";
import { calcPage } from "./views/calc.js";
import { welcomePage } from "./views/welcome.js";
import { accountPage } from "./views/account.js";
import { pricingPage, billingReturnPage } from "./views/pricing.js";
import { studioPage } from "./views/studio.js";
import { transferiqPage } from "./views/transferiq.js";
import { activationPage } from "./views/activation.js";
import { pulsePage } from "./views/pulse.js";
import { surveyPage } from "./views/survey.js";
import { roiPage } from "./views/roi.js";
import { derailmentPage, takePage, reportPage } from "./views/derailment.js";
import { derailmentPreviewPage, roiPreviewPage } from "./views/teasers.js";
import { allowed } from "./catalog.js";
import { drawSidebar } from "./views/sidebar.js";
import { privacyPage } from "./views/privacy.js";
import { termsPage, refundsPage, helpPage } from "./views/policies.js";

let role; // professional role, loaded once per visit after sign-in
let meCache = null, meAt = 0; // /api/me, kept for 20 seconds so the sidebar does not refetch on every page
const getMe = async () => { if (!meCache || Date.now() - meAt > 20000) { meCache = await api.get("/api/me"); meAt = Date.now(); } return meCache; };
const main = document.getElementById("main"), header = document.getElementById("site-header");
const routes = [
  { re: /^\/$/, public: true, run: (m) => (signedIn() ? "/dashboard" : landing(main)) },
  { re: /^\/sign-in$/, public: true, run: () => authView("in")(main) },
  { re: /^\/sign-up$/, public: true, run: () => authView("up")(main) },
  { re: /^\/welcome$/, noRole: true, noSide: true, run: () => welcomePage(main, navigate, (r) => { role = r; }) },
  { re: /^\/privacy$/, public: true, side: true, run: () => privacyPage(main) },
  { re: /^\/terms$/, public: true, side: true, run: () => termsPage(main) },
  { re: /^\/refunds$/, public: true, side: true, run: () => refundsPage(main) },
  { re: /^\/help$/, public: true, side: true, run: () => helpPage(main) },
  { re: /^\/pricing$/, public: true, side: true, run: () => pricingPage(main, navigate) },
  { re: /^\/billing\/return$/, run: () => billingReturnPage(main, async () => { try { await auth().session.getToken({ skipCache: true }); } catch {} meAt = 0; }) },
  { re: /^\/account$/, noRole: true, run: () => accountPage(main, navigate) },
  { re: /^\/dashboard$/, run: () => dashboard(main) },
  { re: /^\/mirror$/, run: () => mirrorPage(main) },
  { re: /^\/mirror\/session\/([12])$/, run: (m) => sessionPage(main, Number(m[1]), navigate) },
  { re: /^\/derailment$/, run: () => derailmentPage(main) },
  { re: /^\/derailment\/take$/, run: () => takePage(main, navigate) },
  { re: /^\/derailment\/report$/, run: () => reportPage(main) },
  { re: /^\/derailment\/preview$/, run: () => derailmentPreviewPage(main) },
  { re: /^\/tools\/roi\/preview$/, run: () => roiPreviewPage(main) },
  { re: /^\/tools\/roi$/, run: async () => { const me = await api.get("/api/me"); return allowed(me.plan, "essential") ? roiPage(main, navigate) : "/tools/roi/preview"; } },
  { re: /^\/tools\/survey\/([a-z0-9-]+)(?:\/(take|report))?$/, run: (m) => surveyPage(main, navigate, m[1], m[2]) },
  { re: /^\/tools\/studio(?:\/(m[1-8]|blueprint))?$/, run: (m) => studioPage(main, navigate, m[1]) },
  { re: /^\/tools\/transferiq\/activation$/, run: () => activationPage(main) },
  { re: /^\/tools\/transferiq(?:\/([0-9a-f-]{36}))?$/, run: (m) => transferiqPage(main, navigate, m[1]) },
  { re: /^\/pulse\/([A-Za-z0-9_-]+)$/, public: true, bare: true, run: (m) => pulsePage(main, m[1]) },
  { re: /^\/tools\/calc\/([a-z0-9-]+)$/, run: (m) => calcPage(main, navigate, m[1]) },
  { re: /^\/respond\/([A-Za-z0-9_-]+)$/, public: true, bare: true, run: (m) => respondPage(main, m[1]) },
];

const shell = document.getElementById("shell"), side = document.getElementById("side");
const closeMenu = () => { shell.classList.remove("side-open"); document.querySelector(".menu-btn")?.setAttribute("aria-expanded", "false"); };
document.getElementById("scrim").addEventListener("click", closeMenu);
addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
const signOut = async () => { try { await auth().signOut(); } catch {} location.assign("/"); };

function drawHeader(bare, me, path, noSide) {
  const user = h("div", {});
  closeMenu();
  if (signedIn() && !bare && !noSide) {
    shell.classList.add("has-side");
    drawSidebar(side, { path, me, signOut });
    const menu = h("button", { type: "button", class: "menu-btn", "aria-expanded": "false", "aria-controls": "side" }, "Menu");
    menu.addEventListener("click", () => { const open = shell.classList.toggle("side-open"); menu.setAttribute("aria-expanded", String(open)); });
    mount(header, menu, h("a", { href: "/dashboard", class: "wordmark", "data-link": "" }, "Virorah Psyche"), user);
    auth().mountUserButton(user);
    return;
  }
  shell.classList.remove("has-side");
  mount(side);
  mount(header, h("a", { href: "/", class: "wordmark", "data-link": "" }, "Virorah Psyche"),
    bare ? null : h("nav", { class: "site-nav", "aria-label": "Main" },
      signedIn() ? [h("a", { href: "/dashboard", "data-link": "" }, "Dashboard"), h("a", { href: "/pricing", "data-link": "" }, "Plans"), h("a", { href: "/account", "data-link": "" }, "Account"), user]
        : [h("a", { href: "/pricing", "data-link": "" }, "Plans"), h("a", { href: "/sign-in", "data-link": "" }, "Sign in")]));
  if (!bare && signedIn()) auth().mountUserButton(user);
}

async function render() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const route = routes.find((r) => r.re.test(path));
  if (!route) { mount(main, h("div", { class: "stack" }, h("h1", {}, "Page not found"), h("p", { class: "lede" }, "That address does not exist."), h("a", { href: "/", class: "btn", "data-link": "" }, "Go to the start"))); return; }
  if (!route.public && !signedIn()) return navigate("/sign-in", true);
  if (route.public) role = undefined;
  if (!route.public && !route.noRole) {
    if (role === undefined) { try { role = (await getMe()).role; } catch { role = undefined; } }
    if (role === null) return navigate("/welcome", true);
  }
  const sidebar = signedIn() && !route.bare && !route.noSide && (!route.public || route.side);
  let me = null;
  if (sidebar) { try { me = await getMe(); } catch { /* sidebar falls back to the free view */ } }
  drawHeader(route.bare, me, path, !sidebar);
  try {
    const out = await route.run(route.re.exec(path));
    if (typeof out === "string" && out.startsWith("/")) return navigate(out, true); // redirect
    document.title = out ? `${out} - Virorah Psyche` : "Virorah Psyche";
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return navigate("/sign-in", true);
    console.error(e);
    mount(main, h("div", { class: "stack" }, h("h1", {}, "Something went wrong"), h("p", { class: "lede" }, e instanceof ApiError ? explain(e) : "This page could not load. Reload to try again."), h("button", { class: "btn", type: "button", onclick: render }, "Try again")));
  }
  window.scrollTo(0, 0); main.focus({ preventScroll: true });
}

export function navigate(path, replace = false) {
  (replace ? history.replaceState : history.pushState).call(history, {}, "", path);
  return render();
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[data-link]");
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== location.origin) return;
  e.preventDefault(); navigate(a.pathname + a.search);
});
addEventListener("popstate", render);

initAnalytics();
initAuth().then(render).catch((e) => {
  console.error(e);
  mount(main, h("div", { class: "stack" }, h("h1", {}, "Sign-in could not load"), h("p", { class: "lede" }, "Psyche needs to reach its sign-in service. Check your connection, turn off any content blocker for this site, and reload.")));
});
