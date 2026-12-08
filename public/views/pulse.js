import { h, mount } from "../dom.js";
import { api, explain } from "../api.js";

const WHY = {
  not_found: ["This link is not valid", "Check that you copied the whole link from the email."],
  already_completed: ["You have already responded", "Thank you. Each link works once."],
  expired: ["This link has expired", "Ask the person who sent it to send a new one."],
};
const LABELS = ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree"];

export async function pulsePage(root, token) {
  document.head.append(h("meta", { name: "robots", content: "noindex,nofollow" }));
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let info;
  try { info = await api.get(`/api/pulse/${encodeURIComponent(token)}`, { auth: false }); }
  catch (e) { const [t, b] = WHY[e.code] || ["Something went wrong", explain(e)]; mount(root, h("div", { class: "stack" }, h("h1", {}, t), h("p", { class: "lede" }, b))); return t; }
  const answers = {}, msg = h("div", { role: "status" });
  const submit = async (e) => {
    e.preventDefault();
    if (info.items.some((i) => !answers[i.id])) return mount(msg, h("p", { class: "notice error", role: "alert" }, "Answer every statement."));
    try { await api.post(`/api/pulse/${encodeURIComponent(token)}`, { answers }, { auth: false }); mount(root, h("div", { class: "stack" }, h("h1", {}, "Thank you"), h("p", { class: "lede" }, "Your answers are combined with other responses and are never shown on their own. You can close this page."))); }
    catch (er) { mount(msg, h("p", { class: "notice error", role: "alert" }, er.code === "already_completed" ? "You have already responded." : explain(er))); }
  };
  mount(root, h("form", { class: "stack", style: "--gap:1.5rem", onsubmit: submit },
    h("h1", { class: "read" }, `Quick check-in on ${info.programme}`),
    h("p", { class: "lede" }, `${info.checkpoint} check-in. Six statements, about 2 minutes. ${info.role === "manager" ? "Answer about the person you manage who took part." : "Answer about your own work."}`),
    info.items.map((it) => h("fieldset", { class: "scale" }, h("legend", {}, it.text),
      h("div", { class: "nodes" }, [1, 2, 3, 4, 5].map((n) => h("label", { class: "node" }, h("input", { type: "radio", name: it.id, value: n, "aria-label": LABELS[n - 1], onchange: () => { answers[it.id] = n; } }), h("span", { class: "dot", "aria-hidden": "true" })))),
      h("div", { class: "poles" }, h("span", {}, "Strongly disagree"), h("span", {}, "Strongly agree")))),
    msg, h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Send my answers"))));
  return "Quick check-in";
}
