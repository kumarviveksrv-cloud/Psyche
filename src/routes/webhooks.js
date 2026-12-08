import { json } from "../lib/http.js";
import { verifySvix } from "../lib/svix.js";
import { erase } from "./account.js";

const MAX_BODY = 65536;

const primaryEmail = (u) => (u.email_addresses || []).find((e) => e.id === u.primary_email_address_id)?.email_address || "";
const fullName = (u) => `${u.first_name || ""} ${u.last_name || ""}`.trim().slice(0, 120);

// Clerk -> Airtable Users sync. Creates or updates one row per Clerk user. Plan is never taken from Clerk
// profile data here; billing events own it. user.deleted erases the person's data (DPDPA), same as self-service deletion.
export async function clerkWebhook({ request, env, db, now }) {
  if (!env.CLERK_WEBHOOK_SECRET) return json({ error: "not_configured" }, 503);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: "too_large" }, 413);
  if (!(await verifySvix(request, raw, env.CLERK_WEBHOOK_SECRET, now))) return json({ error: "invalid_signature" }, 400);
  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: "invalid_request" }, 400); }
  if (event.type === "user.deleted") {
    const id = event.data?.id;
    if (typeof id !== "string" || !id.startsWith("user_")) return json({ error: "invalid_request" }, 400);
    const r = await erase(db, id);
    return json({ ok: true, complete: r.complete });
  }
  if (event.type !== "user.created" && event.type !== "user.updated") return json({ ok: true, ignored: true });
  const u = event.data || {};
  if (typeof u.id !== "string" || !u.id.startsWith("user_")) return json({ error: "invalid_request" }, 400);

  const profile = { email: primaryEmail(u), name: fullName(u) };
  const existing = await db.list("Users", { where: { clerk_user_id: u.id }, max: 1 });
  if (existing[0]) await db.update("Users", existing[0].id, profile);
  else await db.create("Users", { clerk_user_id: u.id, ...profile, plan: "free" });
  return json({ ok: true });
}
