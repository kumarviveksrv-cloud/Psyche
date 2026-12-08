// Tiny helpers so content files stay readable. No logic lives here.
export const it = (id, dimension, text, opts = {}) => ({ id, dimension, text, ...(opts.reverse ? { reverse: true } : {}), ...(opts.lens ? { lens: opts.lens } : {}) });
export const dim = (key, name, summary, low, mid, high) => ({ key, name, summary, bands: { low: { meaning: low[0], actions: low.slice(1) }, mid: { meaning: mid[0], actions: mid.slice(1) }, high: { meaning: high[0], actions: high.slice(1) } } });
export const R = (text) => ({ text, reverse: true });
