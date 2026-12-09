import { h, mount } from "../dom.js";
import { api } from "../api.js";
import { auth } from "../auth.js";
import { link, chip } from "../components.js";
import { ApiError } from "../api.js";
import { GROUPS, TOOLS, allowed, PLAN_LABEL } from "../catalog.js";

export async function dashboard(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  const [me, rep] = await Promise.all([api.get("/api/me"), api.get("/api/tools/mirror/report")]);
  const name = auth().user?.firstName;
  const paid = ["essential", "professional", "team"].includes(me.plan);
  let shadow = false;
  if (paid) { try { await api.get("/api/tools/derailment/latest"); shadow = true; } catch (e) { if (!(e instanceof ApiError) || e.status !== 404) throw e; } }
  const done = rep.status === "ready" ? { 1: true, 2: true } : rep.done;
  const next = !done[1] ? 1 : !done[2] ? 2 : 0;

  const mirrorAction = next ? link(`/mirror/session/${next}`, next === 1 && !done[2] ? "Start Mirror" : "Continue Mirror", "btn") : link("/mirror", "View your report", "btn");
  const mirrorState = rep.status === "ready" ? "Both sessions done" : done[1] || done[2] ? "One of two sessions done" : "Two sessions, about 4 minutes each. Add colleague views afterwards.";

  const row = (t) => h("section", { class: "row" },
    h("div", {}, h("h2", {}, t.name, " ", allowed(me.plan, t.plan) ? (t.plan === "free" ? chip("Free", "good") : null) : chip(PLAN_LABEL[t.plan], "good")), h("p", { class: "desc" }, t.desc)),
    allowed(me.plan, t.plan) ? link(t.href, "Open", "btn") : h("div", { class: "actions" }, t.href === "/tools/roi" ? link("/tools/roi/preview", "Try a preview", "btn") : null, link("/pricing", "See plans", "btn secondary")));
  const groupRows = (g, noHeading) => { const ts = TOOLS.filter((t) => t.group === g); return ts.length ? [...(noHeading ? [] : [h("h2", { class: "group" }, g)]), ...ts.map(row)] : []; };

  const start = !done[1] || !done[2]
    ? { title: "Start with Mirror", text: "See how you lead at home and at work, then add colleague views. Two sessions, about 4 minutes each.", href: `/mirror/session/${next}`, cta: next === 1 && !done[2] ? "Start Mirror" : "Continue Mirror" }
    : !paid ? { title: "Try the Shadow Map preview", text: "Answer 6 scenarios, free, and see which blind spot your answers lean towards.", href: "/derailment/preview", cta: "Try the preview" }
    : !shadow ? { title: "Take the Manager Shadow Map", text: "Twelve scenarios, about 8 minutes, with a 30, 60 and 90 day development plan.", href: "/derailment", cta: "Start" }
    : { title: "Add colleague views to Mirror", text: "Your self view is done. Colleagues complete the picture.", href: "/mirror", cta: "Open Mirror" };

  mount(root, h("div", { class: "stack", style: "--gap:2rem" },
    h("h1", {}, name ? `Welcome, ${name}` : "Welcome"),
    h("section", { class: "start" }, h("div", {}, h("h2", {}, start.title), h("p", {}, start.text)), link(start.href, start.cta, "btn")),
    h("div", { class: "rows" },
      h("h2", { class: "group" }, "Assess"),
      h("section", { class: "row lead" },
        h("div", {}, h("h2", {}, "Mirror"), h("p", { class: "desc" }, "A baseline of how a leader behaves at home versus at work, compared with how colleagues see them. Use it to open a coaching or development conversation."), h("p", { class: "small muted", style: "margin-top:.5rem" }, mirrorState)),
        mirrorAction),
      h("section", { class: "row" },
        h("div", {},
          h("h2", {}, "The Manager Shadow Map ", paid ? null : chip("Essential plan", "good")),
          h("p", { class: "desc" }, "A diagnostic of eight blind spots that derail good managers. 12 scenarios, about 8 minutes, with a 30, 60 and 90 day development plan."),
          h("p", { class: "sample" }, "Sample result line: “You make your team visible and it shows.”")),
        paid ? link(shadow ? "/derailment/report" : "/derailment", shadow ? "View your report" : "Start", "btn") : h("div", { class: "actions" }, link("/derailment/preview", "Try a preview", "btn"), link("/pricing", "See plans", "btn secondary"))),
      ...groupRows("Assess", true),
      ...GROUPS.slice(1).flatMap((g) => groupRows(g)))));
  return "Dashboard";
}

