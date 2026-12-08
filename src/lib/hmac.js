// Constant-time HMAC-SHA256 check for a hex signature (Razorpay). WebCrypto verify() does the comparison.
export async function verifyHmacHex(secret, body, hexSignature) {
  if (!secret || typeof hexSignature !== "string" || !/^[0-9a-f]{64}$/i.test(hexSignature)) return false;
  const sig = Uint8Array.from(hexSignature.match(/../g).map((b) => parseInt(b, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, sig, new TextEncoder().encode(body));
}
