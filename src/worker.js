import { verifyClerk } from "./auth.js";
import { hasAccess } from "./plans.js";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (url.pathname === "/api/health") return json({ ok: true, product: "Virorah Psyche" });

    const claims = await verifyClerk(request, env).catch(() => null);
    if (!claims) return json({ error: "unauthorized" }, 401);
    const plan = claims.metadata?.plan || claims.public_metadata?.plan || "free";

    if (url.pathname === "/api/me") return json({ userId: claims.sub, plan });

    // Example gate for a paid tool. Real tool routes follow this pattern.
    if (url.pathname.startsWith("/api/tools/pro/")) {
      if (!hasAccess(plan, "professional")) return json({ error: "upgrade_required", required: "professional" }, 403);
      return json({ ok: true });
    }
    return json({ error: "not_found" }, 404);
  },
};
