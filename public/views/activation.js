import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { notice, link } from "../components.js";

// Manager Activation Library: fixed prompts per programme type and moment. Sending stores nothing.
function parse(text) {
  const out = [];
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const [email, who] = line.split(",").map((s) => s.trim());
    if (!email) return { error: "Each line needs the manager's email, and optionally the participant's name after a comma." };
    out.push({ email, who: who || "" });
  }
  return out.length ? { managers: out } : { error: "Add at least one manager." };
}

export async function activationPage(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  try {
    const lib = await api.get("/api/tools/transferiq/activation"), msg = h("div", { role: "status" }), list = h("div", { class: "stack", style: "--gap:0.75rem" });
    const type = h("select", { id: "ty" }, lib.types.map((t) => h("option", { value: t.v }, t.l)));
    const moment = h("select", { id: "mo" }, lib.moments.map((m) => h("option", { value: m.v }, m.l)));
    const prog = h("input", { id: "pg", type: "text", maxlength: "60", autocomplete: "off" }), from = h("input", { id: "fn", type: "text", maxlength: "60", autocomplete: "name" });
    const ta = h("textarea", { id: "mg", rows: "5", placeholder: "her.manager@example.com, Asha" });
    const draw = () => { const t = lib.types.find((x) => x.v === type.value); mount(list, h("ol", { class: "invites" }, lib.moments.map((m, i) => h("li", {}, h("span", {}, h("strong", {}, m.l + ". "), t.prompts[i]))))); };
    type.onchange = draw; draw();
    const send = async (e) => {
      e.preventDefault();
      const r = parse(ta.value); if (r.error) return mount(msg, notice(r.error, true));
      try { const out = await api.post("/api/tools/transferiq/activation/send", { type: type.value, moment: moment.value, fromName: from.value, programme: prog.value, managers: r.managers }); mount(msg, notice(`Sent ${out.sent} email${out.sent === 1 ? "" : "s"}. We do not keep these email addresses.`)); ta.value = ""; }
      catch (er) { mount(msg, notice(er.code === "invalid_input" ? "Check the programme name, your name and the emails (up to 50, one line each)." : er.code === "duplicate_email" ? "An email appears more than once." : er.code === "email_failed" ? "The emails could not be sent. Nothing was sent, try again in a minute." : explain(er), true)); }
    };
    mount(root, h("div", { class: "stack", style: "--gap:1.5rem" }, link("/tools/transferiq", "TransferIQ pulses", "muted"), h("h1", {}, "Manager Activation Library"),
      h("p", { class: "lede" }, "Five questions a manager asks a participant, at the five moments that decide whether learning is used: before the programme, right after, and two weeks, one month and three months later."),
      h("p", { class: "read muted" }, "The questions are fixed and written for each type of programme. Nothing is generated. Pick the programme type, then email a manager the question for the right moment."),
      h("div", { class: "field" }, h("label", { for: "ty" }, "Programme type"), type), list,
      h("form", { class: "stack", onsubmit: send }, h("h2", {}, "Email a prompt to managers"),
        h("p", { class: "muted read" }, "One line per manager: their email, then optionally the name of the participant. The manager receives the question for the moment you choose. Only send to managers who know about the programme."),
        h("div", { class: "field" }, h("label", { for: "mo" }, "Moment"), moment), h("div", { class: "field" }, h("label", { for: "pg" }, "Programme name (shown in the email)"), prog),
        h("div", { class: "field" }, h("label", { for: "fn" }, "Your name (shown in the email)"), from), h("div", { class: "field" }, h("label", { for: "mg" }, "Managers"), ta), msg,
        h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Send emails")))));
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) { mount(root, h("div", { class: "stack" }, h("h1", {}, "Manager Activation Library"), h("p", { class: "lede" }, "This tool is part of the Professional plan."), h("div", { class: "actions" }, link("/pricing", "See plans", "btn")))); return "Upgrade needed"; }
    mount(root, notice(explain(e), true));
  }
  return "Manager Activation Library";
}
