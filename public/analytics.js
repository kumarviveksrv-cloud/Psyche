// Google Analytics 4, loaded only after the visitor says yes, and never in a session that opened a private invite link.
// Invite pages carry a one-time secret in the address; GA records full addresses, so those sessions never load it.
import { CONFIG } from "./config.js";
import { h } from "./dom.js";

const KEY = "psyche_analytics";
const PRIVATE = /^\/(respond|pulse)\//;
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); } catch {} };

function load() {
  const id = CONFIG.gaId;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(s);
}

function banner() {
  const bar = h("div", { class: "consent", role: "region", "aria-label": "Analytics choice" },
    h("p", {}, "Allow anonymous usage analytics? It shows which pages are used so Psyche can improve. No ads, and your answers are never sent. ", h("a", { href: "/privacy", "data-link": "" }, "Privacy policy"), "."),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", onclick: () => { write("yes"); bar.remove(); load(); } }, "Allow"),
      h("button", { type: "button", class: "btn secondary", onclick: () => { write("no"); bar.remove(); } }, "No thanks")));
  document.body.append(bar);
}

export function initAnalytics() {
  if (!CONFIG.gaId || CONFIG.mock || window.__psycheNoAnalytics) return;
  if (PRIVATE.test(location.pathname)) { window.__psycheNoAnalytics = true; return; }
  const c = read();
  if (c === "yes") load(); else if (c !== "no") banner();
}
