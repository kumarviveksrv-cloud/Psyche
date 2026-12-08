import { h, mount } from "../dom.js";
import { api } from "../api.js";
import { auth } from "../auth.js";
import { link, chip } from "../components.js";
import { ApiError } from "../api.js";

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

  mount(root, h("div", { class: "stack", style: "--gap:2rem" },
    h("h1", {}, name ? `Welcome, ${name}` : "Welcome"),
    h("p", { class: "lede" }, "Assess first, then design the development conversation. New tools are added as they are built."),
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
        paid ? link(shadow ? "/derailment/report" : "/derailment", shadow ? "View your report" : "Start", "btn") : h("p", { class: "small muted" }, "Plans open soon.")),
      h("h2", { class: "group" }, "Prove"),
      h("section", { class: "row" },
        h("div", {}, h("h2", {}, "Training ROI and impact ", chip("Free", "good")), h("p", { class: "desc" }, "Build the business case for a programme. Calculate a Phillips ROI, or switch to a Kirkpatrick evaluation against stakeholder expectations. Export to Excel or PDF.")),
        link("/tools/roi", "Open calculator", "btn")),
      h("h2", { class: "group" }, "In development"),
      h("section", { class: "row quiet" }, h("div", {}, h("h2", {}, "More diagnostics and planning tools"), h("p", { class: "desc" }, "Psychological safety, emotional intelligence, team dynamics and change readiness diagnostics, plus L&D planning tools such as needs analysis and budget calculators.")), h("span", {})))));
  return "Dashboard";
}
