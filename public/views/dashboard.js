import { h, mount } from "../dom.js";
import { api } from "../api.js";
import { auth } from "../auth.js";
import { link, chip } from "../components.js";

export async function dashboard(root) {
  mount(root, h("p", { class: "muted" }, "Loading..."));
  const [me, rep] = await Promise.all([api.get("/api/me"), api.get("/api/tools/mirror/report")]);
  const name = auth().user?.firstName;
  const paid = ["essential", "professional", "team"].includes(me.plan);
  const done = rep.status === "ready" ? { 1: true, 2: true } : rep.done;
  const next = !done[1] ? 1 : !done[2] ? 2 : 0;

  const mirrorAction = next ? link(`/mirror/session/${next}`, next === 1 && !done[2] ? "Start Mirror" : "Continue Mirror", "btn") : link("/mirror", "View your report", "btn");
  const mirrorState = rep.status === "ready" ? "Both sessions done" : done[1] || done[2] ? "One of two sessions done" : "Two sessions, about 4 minutes each";

  mount(root, h("div", { class: "stack", style: "--gap:2rem" },
    h("h1", {}, name ? `Welcome, ${name}` : "Welcome"),
    h("div", { class: "rows" },
      h("section", { class: "row lead" },
        h("div", {}, h("h2", {}, "Mirror"), h("p", { class: "desc" }, "See how you show up at home, at work, and to the people around you."), h("p", { class: "small muted", style: "margin-top:.5rem" }, mirrorState)),
        mirrorAction),
      h("section", { class: "row" },
        h("div", {},
          h("h2", {}, "The Manager Shadow Map ", chip(paid ? "Opening soon" : "Essential plan", paid ? "" : "good")),
          h("p", { class: "desc" }, "Eight blind spots that quietly derail good managers. 12 scenarios, about 8 minutes, and a personal 30, 60 and 90 day plan."),
          h("p", { class: "sample" }, "“You make your team visible and it shows.”")),
        h("p", { class: "small muted" }, paid ? "Your plan includes it." : "Plans open soon.")),
      h("section", { class: "row quiet" }, h("div", {}, h("h2", {}, "More tools"), h("p", { class: "desc" }, "Psychological safety, emotional intelligence and team tools are being built.")), h("span", {})))));
  return "Dashboard";
}
