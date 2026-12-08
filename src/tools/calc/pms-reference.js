// Reference population for the Learning Impact Simulator: aggregates from the 750-employee simulation in the PMS Toolkit.
// Counts and total annual salary (converted to USD at fixed indicative rates: EUR 1.08, GBP 1.27, INR 0.012, SGD 0.74, AED 0.272, JPY 0.0067)
// by performance rating (1 to 5) and potential rating. No names, IDs or individual records are included.
// This is a synthetic simulation set, not real workforce data. Use it for the shape of a typical workforce, not as evidence.
export const POP_SIZE = 750;
export const CELLS = [
  { perf: 1, pot: 2, n: 24, usd: 1629248 }, { perf: 1, pot: 3, n: 5, usd: 259619 },
  { perf: 2, pot: 2, n: 121, usd: 10525231 }, { perf: 2, pot: 3, n: 27, usd: 2185015 },
  { perf: 3, pot: 2, n: 152, usd: 12985592 }, { perf: 3, pot: 3, n: 136, usd: 15085995 },
  { perf: 4, pot: 2, n: 80, usd: 7251523 }, { perf: 4, pot: 3, n: 120, usd: 13309859 },
  { perf: 5, pot: 2, n: 34, usd: 3997040 }, { perf: 5, pot: 3, n: 51, usd: 5611728 },
];
