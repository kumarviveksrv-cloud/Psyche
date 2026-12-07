import { test } from "node:test";
import assert from "node:assert";
import { airtable, formula } from "../src/lib/airtable.js";
import { sendBatch, inviteEmail } from "../src/lib/email.js";
import { newToken, hashToken, validTokenShape } from "../src/lib/tokens.js";

test("formula escapes quotes, backslashes and control characters so input cannot change the query", () => {
  assert.equal(formula({ a: "x' OR 1=1 OR '" }), "{a}='x\\' OR 1=1 OR \\''");
  assert.equal(formula({ a: "back\\slash\n" }), "{a}='back\\\\slash'");
  assert.equal(formula({ a: "u", n: 2 }), "AND({a}='u',{n}=2)");
});

test("client sends bearer auth, typecast on writes, and retries 429 then gives up", async () => {
  const calls = [];
  const mk = (statuses) => airtable({ AIRTABLE_BASE_ID: "appX", AIRTABLE_TOKEN: "tok" }, async (url, init) => {
    calls.push({ url, init }); const s = statuses.shift() ?? 200;
    return { ok: s < 300, status: s, json: async () => ({ records: [], id: "rec1", fields: {} }) };
  });
  await mk([429, 200]).create("Users", { a: 1 });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.headers.authorization, "Bearer tok");
  assert.equal(JSON.parse(calls[0].init.body).typecast, true);
  calls.length = 0;
  await assert.rejects(mk([429, 429, 429]).list("Users", { where: { clerk_user_id: "u" } }), /airtable_busy/);
  assert.equal(calls.length, 3);
  assert.match(decodeURIComponent(calls[0].url), /filterByFormula=\{clerk_user_id\}='u'/);
});

test("tokens: 43 url-safe chars, unique, hash is stable and different from the token", async () => {
  const a = newToken(), b = newToken();
  assert.ok(validTokenShape(a) && a !== b);
  assert.equal(await hashToken(a), await hashToken(a));
  assert.notEqual(await hashToken(a), a);
  assert.equal(validTokenShape("../../etc"), false);
});

test("invite email escapes HTML in names and sends one batch request", async () => {
  const m = inviteEmail({ fromName: `<b>"Eve"</b>`, link: "https://x.test/respond/abc", days: 21 });
  assert.ok(!m.html.includes("<b>")); assert.ok(m.subject.includes("Eve"));
  let seen;
  await sendBatch({ RESEND_API_KEY: "k" }, [{ to: "a@b.com", ...m }], async (url, init) => { seen = { url, init }; return { ok: true }; });
  assert.equal(seen.url, "https://api.resend.com/emails/batch");
  assert.equal(JSON.parse(seen.init.body)[0].from, "Virorah Psyche <psyche@virorah.com>");
  assert.equal(JSON.parse(seen.init.body)[0].reply_to, "info@virorah.com");
  await assert.rejects(sendBatch({}, [], async () => ({ ok: false, status: 422 })), /email_422/);
});
