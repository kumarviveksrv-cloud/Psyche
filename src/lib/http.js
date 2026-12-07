export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

export async function readJson(request, max = 16384) {
  const text = await request.text();
  if (text.length > max) return { error: "too_large" };
  try { return { value: JSON.parse(text) }; } catch { return { error: "bad_json" }; }
}
