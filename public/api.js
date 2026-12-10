import { getToken } from "./auth.js";

export class ApiError extends Error {
  constructor(status, code, data) { super(code); this.status = status; this.code = code; this.data = data || {}; }
}
async function request(method, path, body, { auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (auth) {
    const token = await getToken();
    if (!token) throw new ApiError(401, "unauthorized");
    headers.authorization = `Bearer ${token}`;
  }
  let res;
  try { res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new ApiError(0, "network"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || "error", data);
  return data;
}
export const api = {
  get: (path, opts) => request("GET", path, undefined, opts),
  post: (path, body, opts) => request("POST", path, body, opts),
  put: (path, body, opts) => request("PUT", path, body, opts),
  del: (path, body, opts) => request("DELETE", path, body, opts),
};
export function explain(e) {
  if (e.status === 0) return "Psyche can't be reached. Check your connection and try again.";
  if (e.status === 429) return "Too many attempts from this connection. Wait a minute and try again.";
  if (e.status === 503) return "Psyche is busy right now. Try again in a few seconds.";
  if (e.status >= 500) return "Something went wrong on our side. Try again in a minute.";
  return "That didn't work. Try again.";
}
