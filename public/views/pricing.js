import { h, mount } from "../dom.js";
import { api, ApiError, explain } from "../api.js";
import { signedIn } from "../auth.js";
import { notice, link, chip } from "../components.js";
import { TOOLS, PLAN_LABEL } from "../catalog.js";

const ORDER = ["free", "essential", "professional"];
const CYCLE_LABEL = { annual: "Annual", half_yearly: "Half-yearly", quarterly: "Quarterly" };
const PERIOD = { annual: "a year", half_yearly: "every 6 months", quarterly: "every 3 months" };
const NAME = { free: "Free", essential: "Essential", professional: "Professional" };
const money = (n, cur) => (cur === "INR" ? `₹${n.toLocaleString("en-IN")}` : `$${n}`);
const date = (sec) => new Date(sec * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const CHECKOUT_ERRORS = {
  payments_not_configured: "Payments are not open yet. Please check back soon.",
  gateway_unavailable: "The payment page could not be reached. Try again in a minute.",
  downgrade_not_allowed: "You already have a higher plan. You can change plans when it ends.",
  role_required: "Only HR, L&D and coaching professionals can buy a plan. Check your role on the Account page.",
};

export async function pricingPage(main, navigate) {
  mount(main, h("p", { class: "muted" }, "Loading..."));
  const [cat, me] = await Promise.all([api.get("/api/billing/plans", { auth: false }), signedIn() ? api.get("/api/me") : null]);
  const cur = cat.currency;
  let cycle = "annual";
  const msg = h("div", { role: "status" }), cards = h("div", { class: "plans" });

  const buy = async (plan, btn) => {
    btn.disabled = true; mount(msg, notice("Taking you to the secure payment page..."));
    try { location.assign((await api.post("/api/billing/checkout", { plan, cycle, currency: cur })).url); }
    catch (e) { mount(msg, notice(e instanceof ApiError && CHECKOUT_ERRORS[e.code] ? CHECKOUT_ERRORS[e.code] : explain(e), true)); btn.disabled = false; }
  };
  // Mirror and the Manager Shadow Map have their own rows on the dashboard, so they are added here from the server's own plan table.
  const extras = [["Mirror", cat.tools.mirror], ["The Manager Shadow Map", cat.tools.derailment]];
  const toolsAt = (plan) => [...extras.filter(([, p]) => p === plan).map(([n]) => n), ...TOOLS.filter((t) => t.plan === plan).map((t) => t.name)];

  const card = (plan) => {
    const tools = toolsAt(plan);
    const head = h("h2", {}, NAME[plan], " ", me?.plan === plan ? chip("Your plan", "good") : null);
    const list = h("ul", { class: "points small" }, ORDER.indexOf(plan) > 0 ? h("li", {}, `Everything in ${NAME[ORDER[ORDER.indexOf(plan) - 1]]}`) : null, tools.map((n) => h("li", {}, n)));
    if (plan === "free") return h("section", { class: "plan" }, head, h("p", { class: "price" }, money(0, cur)), h("p", { class: "muted small" }, "No payment, no end date."), list,
      signedIn() ? null : h("div", { class: "actions" }, link("/sign-up", "Create a free account", "btn secondary")));
    const price = cat.plans[plan][cycle]?.[cur];
    if (price === undefined) return h("section", { class: "plan" }, head, h("p", { class: "muted" }, `${CYCLE_LABEL[cycle]} billing is not offered for ${NAME[plan]}. Choose another period.`), list);
    const months = cat.cycles[cycle];
    const have = me && ORDER.indexOf(me.plan) > ORDER.indexOf(plan);
    const open = cat.open[cur];
    const btn = h("button", { type: "button", class: "btn", disabled: !open || have ? "" : null }, me?.plan === plan ? "Renew" : "Buy");
    btn.addEventListener("click", () => buy(plan, btn));
    return h("section", { class: "plan" }, head,
      h("p", { class: "price" }, money(price, cur), " ", h("span", { class: "per" }, PERIOD[cycle])),
      h("p", { class: "muted small" }, `${money(Math.round(price / months), cur)} a month. ${cur === "INR" ? "Includes GST." : "Local taxes may be added at checkout."}`),
      me?.plan === plan && me.planUntil ? h("p", { class: "small" }, `Ends on ${date(me.planUntil)}. Renewing adds time after that date.`) : null,
      list,
      h("div", { class: "actions" }, signedIn() ? [btn, !open ? h("p", { class: "muted small" }, "Payments open soon.") : have ? h("p", { class: "muted small" }, "Included in your current plan.") : null] : link("/sign-up", "Create an account to buy", "btn")));
  };
  const draw = () => mount(cards, ORDER.map(card));
  const picker = h("fieldset", { class: "stack cycles" }, h("legend", {}, "Billing period"),
    h("div", { class: "cyclebar" }, Object.keys(CYCLE_LABEL).map((c) => h("label", { class: "choice" }, h("input", { type: "radio", name: "cycle", value: c, checked: c === cycle ? "" : null, onchange: () => { cycle = c; draw(); } }), h("span", {}, CYCLE_LABEL[c], c === "annual" ? " (best value)" : "", c === "quarterly" ? " (Essential only)" : "")))));
  draw();

  mount(main, h("div", { class: "stack", style: "--gap:1.5rem" },
    h("h1", {}, "Plans"),
    h("p", { class: "lede" }, "Psyche is built only for HR, L&D and coaching professionals. You pay for a period and nothing renews on its own. We email you 30 days before your plan ends."),
    picker, cards, msg,
    h("p", { class: "muted small read" }, "A plan ends on its end date and your account returns to Free. Your saved results stay with you. If you change your mind within 7 days of paying, write to ", h("a", { href: "mailto:support@virorah.com" }, "support@virorah.com"), " for a refund."),
    h("p", { class: "muted small read" }, "Teams of 5 or more: ", h("a", { href: "mailto:support@virorah.com?subject=Psyche%20for%20teams" }, "write to us"), " and we will set up a team plan.")));
  return "Plans";
}

// Where the gateway sends people after paying. Access is granted by the gateway's signed message, not by this page,
// so this page just waits for it to arrive.
export async function billingReturnPage(main, getFresh) {
  mount(main, h("div", { class: "stack" }, h("h1", {}, "Confirming your payment"), h("p", { class: "lede", role: "status" }, "This usually takes a few seconds.")));
  for (let i = 0; i < 12; i++) {
    await getFresh();
    const me = await api.get("/api/me");
    if (me.plan !== "free" && me.planUntil) {
      mount(main, h("div", { class: "stack" }, h("h1", {}, "You're all set"), h("p", { class: "lede" }, `Your ${PLAN_LABEL[me.plan] || me.plan} is active until ${date(me.planUntil)}.`),
        h("div", { class: "actions" }, link("/dashboard", "Go to the dashboard", "btn"))));
      return "Payment confirmed";
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  mount(main, h("div", { class: "stack" }, h("h1", {}, "Still confirming"), h("p", { class: "lede" }, "Your payment has not been confirmed yet. This can take a few minutes. Your plan switches on by itself once it is. If nothing changes within an hour, write to support@virorah.com with your payment receipt."),
    h("div", { class: "actions" }, link("/dashboard", "Go to the dashboard", "btn secondary"))));
  return "Payment pending";
}
