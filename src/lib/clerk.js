// Clerk Backend API: only what account deletion needs. A 404 means the user is already gone, which is the goal.
export async function deleteClerkUser(env, userId, f = fetch) {
  if (!env.CLERK_SECRET_KEY) throw new Error("clerk_not_configured");
  const res = await f(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, { method: "DELETE", headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}` } });
  if (!res.ok && res.status !== 404) throw new Error(`clerk_${res.status}`);
}

// Merges keys into the user's public metadata (which the session token carries as `metadata`).
export async function setPublicMetadata(env, userId, patch, f = fetch) {
  if (!env.CLERK_SECRET_KEY) throw new Error("clerk_not_configured");
  const res = await f(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}/metadata`, {
    method: "PATCH", headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ public_metadata: patch }) });
  if (!res.ok) throw new Error(`clerk_${res.status}`);
}

// Reads the user's current public metadata (plan, plan_until, role). Billing needs the live value, not the 60 second token.
export async function getPublicMetadata(env, userId, f = fetch) {
  if (!env.CLERK_SECRET_KEY) throw new Error("clerk_not_configured");
  const res = await f(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, { headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}` } });
  if (!res.ok) throw new Error(`clerk_${res.status}`);
  return (await res.json()).public_metadata || {};
}
