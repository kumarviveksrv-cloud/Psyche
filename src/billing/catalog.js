// Single source of truth for what is sold. Prices are the locked launch prices (whole rupees and dollars).
// INR prices include GST. The browser never sends a price: the server looks it up here, so a tampered request cannot underpay.
export const CYCLES = { quarterly: { months: 3 }, half_yearly: { months: 6 }, annual: { months: 12 } };
export const CATALOG = {
  essential: { quarterly: { INR: 899, USD: 21 }, half_yearly: { INR: 1499, USD: 35 }, annual: { INR: 2499, USD: 59 } },
  professional: { half_yearly: { INR: 4199, USD: 89 }, annual: { INR: 6999, USD: 149 } },
};
export const SELLABLE = Object.keys(CATALOG);
export const RANK = { free: 0, essential: 1, professional: 2, team: 3 };
export const rank = (plan) => RANK[plan] ?? 0;

// Returns { plan, cycle, currency, amount (smallest unit: paise or cents), months } or null when that combination is not sold.
export function quote(plan, cycle, currency) {
  const price = Object.hasOwn(CATALOG, plan) && Object.hasOwn(CATALOG[plan], cycle) ? CATALOG[plan][cycle][currency] : undefined;
  if (!price) return null;
  return { plan, cycle, currency, amount: price * 100, months: CYCLES[cycle].months };
}

// Calendar months, clamped to the month end (31 Aug + 6 months is 28 Feb, not 3 Mar). Works in epoch seconds.
export function addMonths(epochSec, n) {
  const d = new Date(epochSec * 1000);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return Math.floor(d.getTime() / 1000);
}

// Moving up a tier mid-term: the unused time on the old plan is converted at the ratio of the two annual list prices.
export function upgradeCredit(currency, fromPlan, toPlan, remainingSec) {
  const from = CATALOG[fromPlan]?.annual?.[currency], to = CATALOG[toPlan]?.annual?.[currency];
  if (!from || !to || remainingSec <= 0) return 0;
  return Math.floor(remainingSec * Math.min(1, from / to));
}

export const isoDate = (epochSec) => new Date(epochSec * 1000).toISOString().slice(0, 10);
