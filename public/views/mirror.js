import { h, mount } from "../dom.js";
import { api, explain } from "../api.js";
import { scale, track, legend, chip, notice, link } from "../components.js";

const KIND = { positive: ["Works in your favour", "good"], context: ["Depends on the role", ""], negative: ["Worth watching", "watch"] };

// Shared by the home/work sessions and the colleague page.
export function questionnaire({ dimensions, onSave, saveLabel }) {
  const answers = {};
  const count = h("span", { class: "muted", "aria-live": "polite" });
  const save = h("button", { type: "button", class: "btn", disabled: true }, saveLabel);
  const msg = h("div", {});
  const refresh = () => {
    const n = Object.keys(answers).length;
    count.textContent = `${n} of ${dimensions.length} answered`;
    save.disabled = n < dimensions.length;
  };
  save.addEventListener("click", async () => {
    save.disabled = true; mount(msg);
    try { await onSave({ ...answers }); }
    catch (e) { mount(msg, notice(e.code === "invalid_answers" ? "Some answers were not accepted. Reload the page and try again." : explain(e), true)); refresh(); }
  });
  refresh();
  return h("div", {}, dimensions.map((d) => scale({ name: d.id, stem: d.stem, low: d.low, high: d.high, value: null, onChange: (n) => { answers[d.id] = n; refresh(); } })),
    msg, h("div", { class: "answerbar" }, count, save));
}

export async function sessionPage(root, n, go) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  const q = await api.get(`/api/tools/mirror/questions?session=${n}`);
  const title = n === 1 ? "At home" : "At work";
  mount(root, h("div", { class: "stack" },
    h("h1", {}, title),
    h("p", { class: "lede" }, n === 1 ? "How you are with the people closest to you. Answer for how you actually are, not how you would like to be." : "How you are with colleagues and in meetings. Answer for how you actually are, not how you would like to be."),
    questionnaire({ dimensions: q.dimensions, saveLabel: "Save answers", onSave: async (answers) => { await api.post(`/api/tools/mirror/session/${n}`, { answers }); go("/mirror"); } })));
  return `Mirror: ${title}`;
}

function startView(done) {
  const row = (n, title, desc) => h("section", { class: "row" },
    h("div", {}, h("h2", {}, title), h("p", { class: "desc" }, desc), done[n] ? h("p", { class: "small muted", style: "margin-top:.4rem" }, "Done") : null),
    link(`/mirror/session/${n}`, done[n] ? "Retake" : "Start", `btn${done[n] ? " secondary" : ""}`));
  return h("div", { class: "stack", style: "--gap:2rem" },
    h("h1", {}, "Mirror"),
    h("p", { class: "lede" }, "Mirror is the self-awareness instrument for HR and L&D professionals. It measures the gap between how you behave at home and at work. Each session is 8 questions and takes about 4 minutes. The report unlocks when both are done, and you can then add colleague views."),
    h("div", { class: "rows" }, row(1, "At home", "How you are with the people closest to you."), row(2, "At work", "How you are with colleagues and in meetings.")));
}

const STATUS = { sent: "Sent", opened: "Opened", completed: "Responded", expired: "Expired" };
const INVITE_ERR = {
  invalid_request: "Enter your name and 3 to 5 different, valid email addresses.",
  work_session_required: "Finish the At work session first.",
  already_invited: "You have already invited some of these people.",
  invite_limit: "You can invite up to 10 people in any 30 days.",
  email_failed: "The emails could not be sent, so nothing was sent. Try again.",
};

function inviteForm(onDone) {
  const name = h("input", { type: "text", id: "from-name", maxlength: "60", autocomplete: "name" });
  const emails = h("textarea", { id: "emails", placeholder: "one address per line" });
  const msg = h("div", {});
  const send = h("button", { type: "submit", class: "btn" }, "Send invitations");
  const form = h("form", { class: "stack", novalidate: true },
    h("label", { class: "field", for: "from-name" }, "Your name", h("span", { class: "hint" }, "Shown in the email and on the page your colleagues open.")), name,
    h("label", { class: "field", for: "emails" }, "Colleagues' email addresses", h("span", { class: "hint" }, "3 to 5 people who work with you. Each gets a private link that works once.")), emails,
    msg, h("div", { class: "actions" }, send));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); send.disabled = true; mount(msg);
    try { await api.post("/api/mirror/invites", { fromName: name.value, emails: emails.value.split(/[\s,;]+/).filter(Boolean) }); await onDone(); }
    catch (err) { mount(msg, notice(INVITE_ERR[err.code] || explain(err), true)); send.disabled = false; }
  });
  return form;
}

function others(rep, dims) {
  const rows = rep.johari.map((r) => {
    const d = dims[r.id]; const blind = r.quadrant === "blind";
    const dir = r.diff > 0 ? d.high : d.low;
    return h("article", { class: "gap" },
      h("header", {}, h("h3", {}, r.name), chip(blind ? "Blind spot" : "Seen the same way", blind ? "watch" : "good")),
      track({ title: r.name, marks: [{ kind: "work", score: r.self }, { kind: "others", score: r.others }], low: d.low, high: d.high }),
      blind ? h("p", { class: "summary" }, `Colleagues see you further toward "${dir}" than you see yourself.`) : null);
  });
  return h("div", {}, legend(["work", "others"]), rows);
}

function invitesBlock(rep, dims, invites, reload) {
  const { completed, needed } = rep.johariProgress;
  const ready = !!rep.johari;
  return h("div", { class: "stack" },
    ready ? others(rep, dims)
      : h("p", { class: "read" }, invites.invites.length
        ? `${completed} of ${needed} responses so far. What colleagues say appears once at least ${needed} have responded, and never one by one.`
        : "Ask 3 to 5 colleagues how they see you on the same eight questions. What they say appears once at least 3 have responded, and never one by one."),
    invites.invites.length ? h("h3", { style: "margin-top:2rem" }, "Invitations") : null,
    invites.invites.length ? h("ul", { class: "invites" }, invites.invites.map((i) => h("li", {}, h("span", {}, i.email), h("span", { class: "muted" }, STATUS[i.status] || i.status)))) : null,
    invites.invites.length ? h("details", {}, h("summary", {}, "Invite more colleagues"), inviteForm(reload)) : inviteForm(reload));
}

export async function mirrorPage(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  const rep = await api.get("/api/tools/mirror/report");
  if (rep.status === "incomplete") { mount(root, startView(rep.done)); return "Mirror"; }
  const dims = Object.fromEntries(rep.dimensions.map((d) => [d.id, d]));
  const live = rep.gaps.filter((g) => g.kind !== "consistent"), same = rep.gaps.filter((g) => g.kind === "consistent");
  const gapView = (g) => h("article", { class: "gap" },
    h("header", {}, h("h3", {}, g.name), ...(g.kind === "consistent" ? [chip("Same in both")] : [chip(...KIND[g.kind])])),
    track({ title: g.name, marks: [{ kind: "home", score: g.home }, { kind: "work", score: g.work }], low: dims[g.id].low, high: dims[g.id].high }),
    h("p", { class: "summary" }, g.summary),
    g.experiment ? h("p", { class: "try" }, h("strong", {}, "Try this"), g.experiment) : null);

  const invitesBox = h("div", {});
  const draw = async () => { const inv = await api.get("/api/mirror/invites"); mount(invitesBox, invitesBlock(rep, dims, inv, async () => { const fresh = await api.get("/api/tools/mirror/report"); Object.assign(rep, fresh); await draw(); })); };
  await draw();

  mount(root, h("div", { class: "stack", style: "--gap:1.5rem" },
    h("div", { class: "actions", style: "margin-bottom:1.5rem" }, h("h1", { style: "margin-right:auto" }, "Your Mirror"), link("/mirror/session/1", "Retake at home", "btn secondary"), link("/mirror/session/2", "Retake at work", "btn secondary")),
    h("section", { class: "section", style: "border:0;margin-top:1rem;padding-top:0" }, h("h2", { style: "margin-bottom:1rem" }, "Summary"), h("div", { class: "blueprint" }, rep.blueprint.map((s) => h("p", {}, s)))),
    h("section", { class: "section" },
      h("h2", { style: "margin-bottom:1rem" }, "Home versus work"), legend(["home", "work"]),
      rep.johari && rep.hiddenSelf.length ? h("p", { class: "notice read", style: "margin:1rem 0" }, `Colleagues may not see this side of you: ${rep.hiddenSelf.map((x) => x.name.toLowerCase()).join(", ")}.`) : null,
      live.map(gapView),
      same.length ? h("details", { style: "margin-top:1.25rem" }, h("summary", {}, `Same in both: ${same.map((g) => g.name.toLowerCase()).join(", ")}`), same.map(gapView)) : null),
    h("section", { class: "section" }, h("h2", { style: "margin-bottom:1rem" }, "How colleagues see you"), invitesBox)));
  return "Your Mirror";
}
