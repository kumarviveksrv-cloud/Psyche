// Invite tokens: 256 random bits, shown once in the email link. Only the SHA-256 hash is stored.
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const newToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
export const validTokenShape = (t) => typeof t === "string" && /^[A-Za-z0-9_-]{43}$/.test(t);
export async function hashToken(token) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
