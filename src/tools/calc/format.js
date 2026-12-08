// Display helpers. A cell is a plain string, or { n, s }: n is the raw number (used for Excel), s the formatted text.
export const CURRENCIES = [{ v: "INR", l: "INR" }, { v: "USD", l: "USD" }, { v: "EUR", l: "EUR" }, { v: "GBP", l: "GBP" }];
export const money = (cur, n) => ({ n: Math.round(n * 100) / 100, s: new Intl.NumberFormat(cur === "INR" ? "en-IN" : "en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n) });
export const num = (n, d = 1) => ({ n: Math.round(n * 10 ** d) / 10 ** d, s: new Intl.NumberFormat("en-US", { maximumFractionDigits: d }).format(n) });
export const pct = (n, d = 0) => ({ n: Math.round(n * 10 ** d) / 10 ** d, s: `${new Intl.NumberFormat("en-US", { maximumFractionDigits: d }).format(n)}%` });
// Block constructors
export const headline = (label, value, text) => ({ type: "headline", label, value, text });
export const facts = (items) => ({ type: "facts", items });
export const table = (title, columns, rows, note) => ({ type: "table", title, columns, rows, ...(note ? { note } : {}) });
export const list = (title, items) => ({ type: "list", title, items });
export const text = (t, title) => ({ type: "text", text: t, ...(title ? { title } : {}) });
export const callout = (t, tone = "") => ({ type: "callout", text: t, tone });
