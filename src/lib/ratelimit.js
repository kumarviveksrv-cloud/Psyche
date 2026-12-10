// Per-visitor limit for the public, link-based routes (/respond and /pulse). Uses a Cloudflare Workers rate limit binding
// (see wrangler.jsonc). It fails open: if the binding is missing or errors, people are never locked out.
export async function allowPublic(env, request) {
  if (!env?.PUBLIC_RL) return true;
  const key = request.headers.get("cf-connecting-ip") || "unknown";
  try { return (await env.PUBLIC_RL.limit({ key })).success !== false; } catch { return true; }
}
