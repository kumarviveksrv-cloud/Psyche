import { verifyClerk } from "./auth.js";
import { handle } from "./router.js";
import { airtable } from "./lib/airtable.js";
import { sendBatch } from "./lib/email.js";
import { deleteClerkUser, setPublicMetadata } from "./lib/clerk.js";

export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    return handle(request, env, { verify: verifyClerk, db: airtable(env), mail: (messages) => sendBatch(env, messages), deleteUser: deleteClerkUser, setMetadata: setPublicMetadata });
  },
};
