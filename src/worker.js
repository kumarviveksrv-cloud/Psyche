import { verifyClerk } from "./auth.js";
import { handle } from "./router.js";
import { airtable } from "./lib/airtable.js";
import { sendBatch } from "./lib/email.js";
import { deleteClerkUser, setPublicMetadata, getPublicMetadata } from "./lib/clerk.js";
import { sendRenewalReminders } from "./billing/reminders.js";

export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    return handle(request, env, { verify: verifyClerk, db: airtable(env), mail: (messages) => sendBatch(env, messages), deleteUser: deleteClerkUser, setMetadata: setPublicMetadata, getMetadata: getPublicMetadata });
  },
  // Daily (see wrangler.jsonc triggers): remind people whose plan ends in about 30 days.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendRenewalReminders({ db: airtable(env), mail: (m) => sendBatch(env, m), now: Date.now(), origin: env.APP_ORIGIN }).catch((e) => console.error("reminders_failed", e?.message)));
  },
};
