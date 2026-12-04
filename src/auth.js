// Verifies a Clerk session JWT using the instance JWKS. No third-party deps.
let jwksCache = { keys: null, at: 0 };

const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function getKeys(url) {
  if (jwksCache.keys && Date.now() - jwksCache.at < 3600_000) return jwksCache.keys;
  const res = await fetch(url);
  if (!res.ok) throw new Error("jwks_fetch_failed");
  jwksCache = { keys: (await res.json()).keys, at: Date.now() };
  return jwksCache.keys;
}

export async function verifyClerk(request, env) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!token) return null;
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) return null;
  const header = JSON.parse(new TextDecoder().decode(b64(h)));
  const key = (await getKeys(env.CLERK_JWKS_URL)).find((k) => k.kid === header.kid);
  if (!key) return null;
  const cryptoKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, b64(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const claims = JSON.parse(new TextDecoder().decode(b64(p)));
  const now = Math.floor(Date.now() / 1000);
  if (claims.exp < now || (claims.nbf && claims.nbf > now)) return null;
  if (env.CLERK_ISSUER && claims.iss !== env.CLERK_ISSUER) return null;
  return claims;
}
