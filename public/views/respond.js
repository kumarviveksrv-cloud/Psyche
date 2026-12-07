import { h, mount } from "../dom.js";
import { api, explain } from "../api.js";
import { questionnaire } from "./mirror.js";

const WHY = {
  not_found: ["This link is not valid", "Check that you copied the whole link from the email."],
  already_completed: ["You have already responded", "Thank you. Each link works once."],
  expired: ["This link has expired", "Ask the person who sent it to invite you again."],
};

export async function respondPage(root, token) {
  const robots = h("meta", { name: "robots", content: "noindex,nofollow" });
  document.head.append(robots);
  mount(root, h("p", { class: "muted" }, "Loading..."));
  let info;
  try { info = await api.get(`/api/respond/${encodeURIComponent(token)}`, { auth: false }); }
  catch (e) {
    const [title, body] = WHY[e.code] || ["Something went wrong", explain(e)];
    mount(root, h("div", { class: "stack" }, h("h1", {}, title), h("p", { class: "lede" }, body)));
    return title;
  }
  const done = () => mount(root, h("div", { class: "stack" }, h("h1", {}, "Thank you"), h("p", { class: "lede" }, "Your answers are combined with other responses and are never shown on their own. You can close this page.")));
  mount(root, h("div", { class: "stack" },
    h("h1", { class: "read" }, `${info.fromName} asked for your honest view`),
    h("p", { class: "lede" }, "Eight short questions about how they come across at work. It takes about 2 minutes and you do not need an account. Answer as you see them, not as you think they would like to be seen."),
    questionnaire({ dimensions: info.dimensions, saveLabel: "Send my answers", onSave: async (answers) => { await api.post(`/api/respond/${encodeURIComponent(token)}`, { answers }, { auth: false }); done(); } })));
  return "Your honest view";
}
