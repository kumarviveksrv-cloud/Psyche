// Verifies Standard Webhooks signatures: Svix (Clerk, headers svix-*) and Dodo Payments (headers webhook-*) use the same scheme.
// Signed content is `${id}.${timestamp}.${rawBody}`, HMAC-SHA256 with the base64 key after "whsec_".
// WebCrypto verify() compares in constant time.
const TOLERANCE_SECONDS = 300;
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function verifySvix(request, rawBody, secret, now = Date.now(), prefix = "svix") {
  const id = request.headers.get(`${prefix}-id`);
  const ts = request.headers.get(`${prefix}-timestamp`);
  const sigHeader = request.headers.get(`${prefix}-signature`);
  if (!id || !ts || !sigHeader || !secret?.startsWith("whsec_")) return false;
  const t = Number(ts);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > TOLERANCE_SECONDS) return false;
  let key;
  try {
    key = await crypto.subtle.importKey("raw", b64(secret.slice(6)), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  } catch { return false; }
  const data = new TextEncoder().encode(`${id}.${ts}.${rawBody}`);
  for (const part of sigHeader.split(" ")) {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) continue;
    try { if (await crypto.subtle.verify("HMAC", key, b64(sig), data)) return true; } catch { /* malformed signature: try the next */ }
  }
  return false;
}

export const verifyDodo = (request, rawBody, secret, now) => verifySvix(request, rawBody, secret, now, "webhook");
