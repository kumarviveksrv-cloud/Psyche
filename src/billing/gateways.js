// Creating a hosted payment page at each gateway. The person pays on the gateway's own page, so no card data touches Psyche.
// Razorpay (India, INR) uses Payment Links; Dodo Payments (merchant of record, USD) uses Checkout Sessions.
// What the page promises is never trusted later: the signed webhook is what grants access.
const DAY = 86400;

export const razorpayReady = (env) => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET);

export function dodoProducts(env) {
  try { const m = JSON.parse(env.DODO_PRODUCTS || "{}"); return m && typeof m === "object" ? m : {}; } catch { return {}; }
}
export const dodoProductFor = (env, plan, cycle) => dodoProducts(env)[`${plan}:${cycle}`] || null;
// Reverse lookup: which plan and cycle a Dodo product id stands for.
export function dodoPlanFor(env, productId) {
  const hit = Object.entries(dodoProducts(env)).find(([, id]) => id === productId);
  if (!hit) return null;
  const [plan, cycle] = hit[0].split(":");
  return { plan, cycle };
}
export const dodoReady = (env) => Boolean(env.DODO_API_KEY && env.DODO_WEBHOOK_SECRET && Object.keys(dodoProducts(env)).length);
const dodoBase = (env) => (env.DODO_ENV === "live" ? "https://live.dodopayments.com" : "https://test.dodopayments.com");

export async function createRazorpayLink(env, { userId, email, quote, now }, f = fetch) {
  const ref = `psy_${crypto.randomUUID().replace(/-/g, "")}`; // 36 characters, under Razorpay's 40 limit
  const res = await f("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: { authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, "content-type": "application/json" },
    body: JSON.stringify({
      amount: quote.amount, currency: "INR", reference_id: ref,
      description: `Virorah Psyche ${quote.plan === "professional" ? "Professional" : "Essential"}, ${quote.months} months`,
      ...(email ? { customer: { email } } : {}),
      notify: { sms: false, email: false },
      callback_url: `${env.APP_ORIGIN}/billing/return`, callback_method: "get",
      notes: { clerk_user_id: userId, plan: quote.plan, cycle: quote.cycle },
      expire_by: Math.floor(now / 1000) + DAY,
    }),
  });
  if (!res.ok) throw new Error(`razorpay_${res.status}`);
  const data = await res.json();
  if (typeof data.short_url !== "string" || !data.short_url.startsWith("https://")) throw new Error("razorpay_bad_response");
  return data.short_url;
}

export async function createDodoCheckout(env, { userId, email, quote }, f = fetch) {
  const productId = dodoProductFor(env, quote.plan, quote.cycle);
  if (!productId) throw new Error("dodo_product_missing");
  const res = await f(`${dodoBase(env)}/checkouts`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.DODO_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      product_cart: [{ product_id: productId, quantity: 1 }],
      ...(email ? { customer: { email } } : {}),
      return_url: `${env.APP_ORIGIN}/billing/return`,
      metadata: { clerk_user_id: userId, plan: quote.plan, cycle: quote.cycle },
    }),
  });
  if (!res.ok) throw new Error(`dodo_${res.status}`);
  const data = await res.json();
  if (typeof data.checkout_url !== "string" || !data.checkout_url.startsWith("https://")) throw new Error("dodo_bad_response");
  return data.checkout_url;
}
