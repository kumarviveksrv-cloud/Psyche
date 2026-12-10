import { handle } from "../src/router.js";
import { SCENARIOS } from "../src/tools/derailment/questions.js";
import { DIMENSIONS } from "../src/tools/mirror/questions.js";

export function fakeDb() {
  const tables = {}; let n = 0;
  const t = (name) => (tables[name] ||= []);
  return {
    tables,
    async list(table, { where = {}, onDate, before, nonEmpty, sort, max = 100 } = {}) {
      let rows = t(table).filter((r) => Object.entries(where).every(([k, v]) => r.fields[k] === v) && (!onDate || r.fields[onDate.field] === onDate.date) && (!before || (r.fields[before.field] && r.fields[before.field] < before.date)) && (!nonEmpty || r.fields[nonEmpty]));
      for (const s of [...(sort || [])].reverse()) rows = [...rows].sort((a, b) => (String(a.fields[s.field]) < String(b.fields[s.field]) ? -1 : 1) * (s.direction === "desc" ? -1 : 1));
      return rows.slice(0, max).map((r) => ({ id: r.id, fields: { ...r.fields } }));
    },
    async create(table, fields) { const r = { id: `rec${++n}`, fields: { ...fields } }; t(table).push(r); return { id: r.id, fields: { ...fields } }; },
    async remove(table, ids) { tables[table] = t(table).filter((r) => !ids.includes(r.id)); },
    async update(table, id, fields) { const r = t(table).find((x) => x.id === id); Object.assign(r.fields, fields); return { id, fields: { ...r.fields } }; },
  };
}

export function harness() {
  const db = fakeDb(); const sent = [];
  const env = { APP_ORIGIN: "https://psyche.test" };
  const verify = async (req) => { const a = req.headers.get("authorization") || ""; if (!a.startsWith("Bearer ")) return null; const [sub, plan, role] = a.slice(7).split("|"); return { sub, metadata: { ...(plan ? { plan } : {}), ...(role ? { role } : {}) } }; };
  const mail = async (m) => { if (harness.failMail) throw new Error("email_500"); sent.push(...m); };
  const call = (method, path, { user, body } = {}) =>
    handle(new Request(`https://psyche.test${path}`, { method, headers: user ? { authorization: `Bearer ${user}` } : {}, body: body === undefined ? undefined : JSON.stringify(body) }), env, { verify, db, mail });
  return { db, sent, call };
}

export const allMirror = (v) => Object.fromEntries(DIMENSIONS.map((d) => [d.id, v]));
export const derailmentBody = () => {
  const scenarios = {};
  for (const s of SCENARIOS) scenarios[s.id] = { most: s.options[0].id, least: s.options[1].id };
  return scenarios;
};
