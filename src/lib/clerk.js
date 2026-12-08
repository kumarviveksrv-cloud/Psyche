// Clerk Backend API: only what account deletion needs. A 404 means the user is already gone, which is the goal.
export async function deleteClerkUser(env, userId, f = fetch) {
  if (!env.CLERK_SECRET_KEY) throw new Error("clerk_not_configured");
  const res = await f(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, { method: "DELETE", headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}` } });
  if (!res.ok && res.status !== 404) throw new Error(`clerk_${res.status}`);
}
