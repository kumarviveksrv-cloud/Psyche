import { h, mount } from "../dom.js";
import { api, explain, ApiError } from "../api.js";
import { notice, link } from "../components.js";

const base = "/tools/transferiq";
const ROLE = { participant: "Participants", manager: "Managers" };
const when = (iso) => { const d = new Date(iso); return iso && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""; };

function gate() {
  return h("div", { class: "stack" }, h("h1", {}, "TransferIQ pulses"), h("p", { class: "lede" }, "This tool is part of the Professional plan."), h("p", { class: "muted" }, "Plans open soon."),
    h("div", { class: "actions" }, link("/dashboard", "Back to dashboard", "btn secondary")));
}

async function home(root, navigate) {
  const { programs } = await api.get("/api/tools/transferiq/programs"), msg = h("div", { role: "status" });
  const name = h("input", { id: "pn", type: "text", maxlength: "60", autocomplete: "off" }), end = h("input", { id: "pe", type: "date" });
  const create = async (e) => {
    e.preventDefault();
    try { const r = await api.post("/api/tools/transferiq/programs", { name: name.value, endDate: end.value }); navigate(`${base}/${r.id}`); }
    catch (er) { mount(msg, notice(er.code === "limit_reached" ? "You have 20 programmes, which is the limit." : er.code === "invalid_input" ? "Enter a programme name and the date it ended." : explain(er), true)); }
  };
  mount(root, h("div", { class: "stack", style: "--gap:1.5rem" }, h("h1", {}, "TransferIQ pulses"),
    h("p", { class: "lede" }, "Ask participants and their managers, 30, 60 and 90 days after a programme, whether the learning is being used."),
    h("p", { class: "read muted" }, "Each person gets a link by email and answers six short statements. You see results only for groups of five or more responses, so no individual can be picked out."),
    h("p", { class: "read" }, link(`${base}/activation`, "Manager Activation Library: questions managers ask participants, by programme type")),
    programs.length ? h("section", { class: "section" }, h("h2", {}, "Your programmes"), h("ul", { class: "invites" }, programs.map((p) => h("li", {}, h("span", {}, link(`${base}/${p.id}`, p.name), h("span", { class: "muted small" }, ` ended ${when(p.endDate)}`)))))) : null,
    h("form", { class: "stack", onsubmit: create }, h("h2", {}, "Add a programme"),
      h("div", { class: "field" }, h("label", { for: "pn" }, "Programme name"), name), h("div", { class: "field" }, h("label", { for: "pe" }, "Date the programme ended"), end), msg,
      h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Add programme")))));
}

function parse(text) {
  const out = [];
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const [label, pe, me] = line.split(",").map((s) => s.trim());
    if (!label || !pe || !me) return { error: `Each line needs a name, the participant's email and their manager's email, separated by commas. Check: ${line.slice(0, 40)}` };
    out.push({ label, participantEmail: pe, managerEmail: me });
  }
  return out.length ? { people: out } : { error: "Add at least one person." };
}

async function programme(root, id) {
  const p = await api.get(`/api/tools/transferiq/programs/${id}`), res = await api.get(`/api/tools/transferiq/programs/${id}/results`);
  const msg = h("div", { role: "status" });
  const sel = h("select", { id: "cp" }, p.checkpoints.map((c) => h("option", { value: c.checkpoint }, `${c.label} check-in (due ${when(c.due)})`)));
  const from = h("input", { id: "fn", type: "text", maxlength: "60", autocomplete: "name" }), ta = h("textarea", { id: "pp", rows: "6", placeholder: "Asha, asha@example.com, her.manager@example.com" });
  const send = async (e) => {
    e.preventDefault();
    const r = parse(ta.value); if (r.error) return mount(msg, notice(r.error, true));
    try { const out = await api.post(`/api/tools/transferiq/programs/${id}/send`, { checkpoint: sel.value, fromName: from.value, people: r.people }); mount(msg, notice(`Sent ${out.sent} emails. Open this page later to see how many have replied.`)); ta.value = ""; setTimeout(() => programme(root, id), 800); }
    catch (er) { mount(msg, notice(er.code === "already_invited" ? "Some of these people were already sent this check-in. Remove them and send again." : er.code === "invalid_input" ? "Check the names and emails (up to 50 people, one line each, no repeated emails) and enter your name." : er.code === "duplicate_email" ? "An email appears more than once." : er.code === "email_failed" ? "The emails could not be sent. Nothing was sent, try again in a minute." : explain(er), true)); }
  };
  const rows = res.groups;
  mount(root, h("div", { class: "stack", style: "--gap:1.5rem" }, link(base, "All programmes", "muted"), h("h1", {}, p.name), h("p", { class: "lede" }, `Programme ended ${when(p.endDate)}.`),
    h("section", { class: "section" }, h("h2", {}, "Check-ins"), h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Check-in", "Due", "Emails sent", "Replies"].map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", {}, p.checkpoints.map((c) => h("tr", {}, h("td", {}, c.label), h("td", {}, when(c.due)), h("td", { class: "num" }, String(c.sent)), h("td", { class: "num" }, String(c.completed))))))),
    h("section", { class: "section" }, h("h2", {}, "Results"), rows.length ? h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Check-in", "Who", "Replies", "Index", "By area"].map((c) => h("th", { scope: "col" }, c)))),
      h("tbody", {}, rows.map((g) => h("tr", {}, h("td", {}, p.checkpoints.find((c) => c.checkpoint === g.checkpoint).label), h("td", {}, ROLE[g.role]), h("td", { class: "num" }, String(g.n)),
        g.suppressed ? h("td", { colspan: "2", class: "muted" }, `Shown once ${res.minGroup} people have replied`) : [h("td", { class: "num" }, `${g.score} (${g.band})`), h("td", {}, g.themes.map((t) => `${t.theme} ${t.score}`).join(", "))])))) : h("p", { class: "muted" }, "No replies yet."),
      h("p", { class: "muted small read" }, "The index runs from 0 to 100: 75 or more is green, 50 to 74 amber, below 50 red. Compare participants with managers: a gap between them is often the most useful finding.")),
    h("form", { class: "stack", onsubmit: send }, h("h2", {}, "Send a check-in"),
      h("p", { class: "muted read" }, "One line per person: their name, their email, their manager's email. Each of them gets a one-time link that expires in 21 days. Only send to people who know about the programme follow-up."),
      h("div", { class: "field" }, h("label", { for: "cp" }, "Check-in"), sel), h("div", { class: "field" }, h("label", { for: "fn" }, "Your name (shown in the email)"), from), h("div", { class: "field" }, h("label", { for: "pp" }, "People"), ta), msg,
      h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Send emails")))));
}

export async function transferiqPage(root, navigate, id) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  try { if (id) await programme(root, id); else await home(root, navigate); }
  catch (e) {
    if (e instanceof ApiError && e.status === 403) { mount(root, gate()); return "Upgrade needed"; }
    if (e instanceof ApiError && e.status === 404) return base;
    mount(root, notice(explain(e), true));
  }
  return "TransferIQ pulses";
}
