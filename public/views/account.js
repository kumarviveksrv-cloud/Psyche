import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { getToken, auth } from "../auth.js";
import { notice, link } from "../components.js";

async function download(msg) {
  try {
    const token = await getToken();
    const res = await fetch("/api/me/export", { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new ApiError(res.status, "error");
    const url = URL.createObjectURL(await res.blob());
    const a = h("a", { href: url, download: "psyche-my-data.json" }); document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    mount(msg, notice("Your data file has been downloaded."));
  } catch (e) { mount(msg, notice(e instanceof ApiError ? explain(e) : explain(new ApiError(0, "network")), true)); }
}

export async function accountPage(main, navigate) {
  const out = h("div", { role: "status" }), delMsg = h("div", { role: "status" });
  const input = h("input", { id: "confirm", type: "text", autocomplete: "off", spellcheck: "false", "aria-describedby": "confirm-help" });
  const del = h("button", { type: "submit", class: "btn", disabled: "" }, "Delete my account and data");
  input.addEventListener("input", () => { del.disabled = input.value.trim() !== "DELETE"; });
  const remove = async () => {
    del.disabled = true; mount(delMsg, notice("Deleting. This can take a few seconds."));
    try {
      for (let i = 0; i < 8; i++) {
        const r = await api.del("/api/me", { confirm: "DELETE" });
        if (r.complete !== false) { try { await auth().signOut(); } catch {} return navigate("/", true); }
      }
      mount(delMsg, notice("Deletion is taking longer than expected. Press the button again to continue.", true)); del.disabled = false;
    } catch (e) {
      if (e instanceof ApiError && e.status === 502) { mount(delMsg, notice("Your data is deleted, but your sign-in could not be removed. Press the button again to finish.", true)); del.disabled = false; return; }
      mount(delMsg, notice(explain(e), true)); del.disabled = false;
    }
  };
  mount(main, h("div", { class: "stack", style: "--gap:1.5rem" },
    h("h1", {}, "Your account and data"),
    h("p", { class: "lede" }, "You control what Psyche holds about you."),
    h("section", { class: "stack" }, h("h2", {}, "Your role"),
      h("p", { class: "read" }, "Psyche is built for HR, L&D and coaching professionals. Your answer decides which tools you can use."),
      h("div", { class: "actions" }, link("/welcome", "Change my role", "btn secondary"))),
    h("section", { class: "stack" }, h("h2", {}, "Download my data"),
      h("p", { class: "read" }, "A JSON file with your profile, assessment results, saved calculator runs, Studio answers, programmes and invites you sent. Secret invite links are never included."),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn secondary", onclick: () => download(out) }, "Download my data")), out),
    h("section", { class: "stack" }, h("h2", {}, "Delete my account"),
      h("p", { class: "read" }, "This permanently deletes your results, saved runs, Studio answers, programmes, TransferIQ responses and invites you sent, then removes your sign-in. It cannot be undone."),
      h("p", { class: "read muted" }, "Payment records, if any, are kept for tax and audit but are detached from you."),
      h("form", { class: "stack", onsubmit: (e) => { e.preventDefault(); if (input.value.trim() === "DELETE") remove(); } },
        h("label", { for: "confirm" }, "Type DELETE to confirm"), input, h("p", { id: "confirm-help", class: "muted small" }, "Capital letters, exactly as shown."),
        delMsg, h("div", { class: "actions" }, del)))));
  return "Account";
}
