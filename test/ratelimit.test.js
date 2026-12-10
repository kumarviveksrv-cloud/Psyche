import { test } from "node:test";
import assert from "node:assert";
import { handle } from "../src/router.js";
import { fakeDb } from "./helpers.js";

const deps = () => ({ verify: async () => null, db: fakeDb(), mail: async () => {}, now: Date.now() });
const req = (path, ip = "1.2.3.4") => new Request(`https://psyche.test${path}`, { headers: { "cf-connecting-ip": ip } });

test("public routes return 429 with retry-after when the limiter says no", async () => {
  const seen = [];
  const env = { APP_ORIGIN: "https://psyche.test", PUBLIC_RL: { limit: async ({ key }) => { seen.push(key); return { success: false }; } } };
  for (const p of ["/api/respond/abc", "/api/pulse/abc"]) {
    const r = await handle(req(p), env, deps());
    assert.equal(r.status, 429);
    assert.equal(r.headers.get("retry-after"), "60");
    assert.deepEqual(await r.json(), { error: "rate_limited" });
  }
  assert.deepEqual(seen, ["1.2.3.4", "1.2.3.4"]);
});

test("public routes work normally when the limiter allows, errors, or is absent", async () => {
  const ok = { APP_ORIGIN: "x", PUBLIC_RL: { limit: async () => ({ success: true }) } };
  const broken = { APP_ORIGIN: "x", PUBLIC_RL: { limit: async () => { throw new Error("down"); } } };
  for (const env of [ok, broken, { APP_ORIGIN: "x" }]) {
    const r = await handle(req("/api/respond/unknowntoken"), env, deps());
    assert.notEqual(r.status, 429);
  }
});

test("the limiter does not touch signed-in or health routes", async () => {
  let calls = 0;
  const env = { APP_ORIGIN: "x", PUBLIC_RL: { limit: async () => { calls++; return { success: false }; } } };
  assert.equal((await handle(req("/api/health"), env, deps())).status, 200);
  assert.equal((await handle(req("/api/me"), env, deps())).status, 401);
  assert.equal(calls, 0);
});
