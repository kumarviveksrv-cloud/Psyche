// Local preview only: serves public/ and runs the real API router against in-memory data. Never deployed.
// Run: node scripts/mock-server.js   then open http://localhost:8787/?plan=essential
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handle } from "../src/router.js";
import { fakeDb } from "../test/helpers.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const db = fakeDb(); const outbox = [];
const env = { APP_ORIGIN: "http://localhost:8787", RAZORPAY_KEY_ID: "x", RAZORPAY_KEY_SECRET: "x", RAZORPAY_WEBHOOK_SECRET: "x", DODO_API_KEY: "x", DODO_WEBHOOK_SECRET: "x", DODO_PRODUCTS: JSON.stringify({ "essential:annual": "p1" }) };
const country = process.env.MOCK_COUNTRY || "IN"; // set MOCK_COUNTRY=US to preview the dollar prices
const fetchImpl = async () => new Response(JSON.stringify({ short_url: "https://pay.example.test/checkout", checkout_url: "https://pay.example.test/checkout" })); // no real gateway calls
const verify = async (req) => { const a = req.headers.get("authorization") || ""; if (!a.startsWith("Bearer ")) return null; const [sub, plan, r0, until] = a.slice(7).split("|"); return { sub, metadata: { ...(plan ? { plan } : {}), ...(until ? { plan_until: until } : {}), ...((roles[sub] ?? (r0 === "unset" ? undefined : r0 || "hr")) ? { role: roles[sub] ?? (r0 || "hr") } : {}) } }; };
const roles = {}; const setMetadata = async (_e, sub, patch) => { if ("role" in patch) roles[sub] = patch.role; };
const mail = async (m) => { outbox.push(...m); };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:8787");
  if (url.pathname === "/__mail") { res.setHeader("content-type", "application/json"); return res.end(JSON.stringify(outbox)); }
  if (url.pathname === "/config.js") { res.setHeader("content-type", "text/javascript"); return res.end("export const CONFIG = { clerkKey: '', mock: true };"); }
  if (url.pathname.startsWith("/api/")) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const rq = new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : body });
    Object.defineProperty(rq, "cf", { value: { country } });
    const r = await handle(rq, env, { verify, db, mail, setMetadata, fetchImpl });
    res.statusCode = r.status; r.headers.forEach((v, k) => res.setHeader(k, v)); return res.end(await r.text());
  }
  let file = path.join(root, url.pathname);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.setHeader("content-type", types[path.extname(file)] || "application/octet-stream");
  res.end(fs.readFileSync(file));
}).listen(8787, () => console.log("Mock Psyche on http://localhost:8787"));
