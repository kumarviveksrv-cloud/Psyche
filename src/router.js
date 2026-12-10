import { hasAccess, TOOL_PLAN, ROLES, effectivePlan } from "./plans.js";
import { json, readJson } from "./lib/http.js";
import { allowPublic } from "./lib/ratelimit.js";
import * as derailment from "./routes/derailment.js";
import * as mirror from "./routes/mirror.js";
import * as johari from "./routes/johari.js";
import { clerkWebhook } from "./routes/webhooks.js";
import * as roi from "./routes/roi.js";
import * as survey from "./routes/survey.js";
import * as calc from "./routes/calc.js";
import * as studio from "./routes/studio.js";
import * as tiq from "./routes/transferiq.js";
import * as account from "./routes/account.js";
import * as billing from "./routes/billing.js";
import { CALCS } from "./tools/calc/registry.js";
import { SURVEYS } from "./tools/survey/registry.js";

// deps: { verify(request, env) -> claims|null, db, mail(messages) }. Injected so the whole API is testable without network.
export async function handle(request, env, deps) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method;
  try {
    if (path === "/api/health") return json({ ok: true, product: "Virorah Psyche" });

    // Signature-verified (Svix), not login-based.
    if (path === "/api/webhooks/clerk") {
      if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
      return await clerkWebhook({ request, env, db: deps.db, now: deps.now });
    }

    // Payment gateway webhooks: signature-verified, not login-based. Plan changes happen only here.
    const nowMs = typeof deps.now === "number" ? deps.now : Date.now();
    const billDeps = { db: deps.db, now: nowMs, getMeta: (id) => deps.getMetadata(env, id), setMeta: (id, patch) => deps.setMetadata(env, id, patch) };
    if (path === "/api/webhooks/razorpay" || path === "/api/webhooks/dodo") {
      if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
      return await (path.endsWith("razorpay") ? billing.razorpayWebhook : billing.dodoWebhook)({ request, env, deps: billDeps });
    }
    if (path === "/api/billing/plans" && method === "GET") return billing.plans({ request, env });

    // Public, token-credentialed responder routes (no login). Rate limited per visitor: they reach Airtable without a login,
    // and Airtable allows only a few requests a second per base, so a flood here would slow the whole app.
    const pub = path.match(/^\/api\/respond\/([^/]+)$/);
    const pulse = path.match(/^\/api\/pulse\/([^/]+)$/);
    if ((pub || pulse) && !(await allowPublic(env, request))) return json({ error: "rate_limited" }, 429, { "retry-after": "60" });
    if (pub) {
      if (method === "GET") return await johari.respondInfo({ db: deps.db, token: pub[1] });
      if (method === "POST") {
        const b = await readJson(request);
        if (b.error) return json({ error: b.error }, 400);
        return await johari.respondSubmit({ db: deps.db, token: pub[1], body: b.value });
      }
      return json({ error: "method_not_allowed" }, 405);
    }

    if (pulse) {
      if (method === "GET") return await tiq.pulseInfo({ db: deps.db, token: pulse[1] });
      if (method === "POST") {
        const b = await readJson(request);
        if (b.error) return json({ error: b.error }, 400);
        return await tiq.pulseSubmit({ db: deps.db, token: pulse[1], body: b.value });
      }
      return json({ error: "method_not_allowed" }, 405);
    }

    const claims = await deps.verify(request, env).catch(() => null);
    if (!claims) return json({ error: "unauthorized" }, 401);
    const meta = claims.metadata || claims.public_metadata || {};
    const role = ROLES.includes(meta.role) ? meta.role : null;
    const plan = effectivePlan(meta.plan, role, meta.plan_until, nowMs);
    const planUntil = plan !== "free" && Number(meta.plan_until) > 0 ? Number(meta.plan_until) : null;
    const ctx = { db: deps.db, mail: deps.mail, env, url, userId: claims.sub, plan };
    const needs = async () => { const b = await readJson(request); return b; };

    if (path === "/api/me" && method === "GET") return json({ userId: claims.sub, plan, role, planUntil });
    if (path === "/api/billing/checkout" && method === "POST") {
      const b = await readJson(request);
      if (b.error) return json({ error: b.error }, 400);
      return await billing.checkout({ request, env, db: deps.db, userId: claims.sub, plan, role, body: b.value, now: nowMs, fetchImpl: deps.fetchImpl });
    }
    if (path === "/api/me/role" && method === "PUT") {
      const b = await readJson(request);
      if (b.error || !ROLES.includes(b.value?.role)) return json({ error: "invalid_request" }, 400);
      try { await deps.setMetadata?.(env, claims.sub, { role: b.value.role }); } catch { return json({ error: "unavailable" }, 502); }
      return json({ role: b.value.role });
    }
    if (path === "/api/me/export" && method === "GET") return await account.exportData({ db: deps.db, userId: claims.sub, plan });
    if (path === "/api/me" && method === "DELETE") {
      const b = await readJson(request);
      if (b.error) return json({ error: b.error }, 400);
      return await account.deleteAccount({ db: deps.db, env, userId: claims.sub, body: b.value, deleteUser: deps.deleteUser });
    }

    // Questionnaire tools: one set of routes for every definition in tools/survey/registry.js.
    const sv = path.match(/^\/api\/tools\/survey\/([a-z0-9-]+)\/(questions|submit|latest)$/);
    if (sv) {
      const def = SURVEYS[sv[1]];
      if (!def) return json({ error: "not_found" }, 404);
      if (!hasAccess(plan, TOOL_PLAN[def.key])) return json({ error: "upgrade_required", required: TOOL_PLAN[def.key], name: def.name }, 403);
      if (sv[2] === "questions" && method === "GET") return survey.questions({ def });
      if (sv[2] === "latest" && method === "GET") return await survey.latest({ ...ctx, def });
      if (sv[2] === "submit" && method === "POST") {
        const b = await needs();
        if (b.error) return json({ error: b.error }, 400);
        return await survey.submit({ ...ctx, def, body: b.value });
      }
      return json({ error: "method_not_allowed" }, 405);
    }

    // Self-coaching studio: eight modules of reflection saved per person.
    const st = path.match(/^\/api\/tools\/studio(?:\/(m[1-8]))?$/);
    if (st) {
      if (!hasAccess(plan, TOOL_PLAN.studio)) return json({ error: "upgrade_required", required: TOOL_PLAN.studio, name: "Self-Coaching Studio" }, 403);
      if (!st[1] && method === "GET") return await studio.overview(ctx);
      if (st[1] && method === "PUT") {
        const b = await needs();
        if (b.error) return json({ error: b.error }, 400);
        return await studio.saveModule({ ...ctx, key: st[1], body: b.value });
      }
      return json({ error: "method_not_allowed" }, 405);
    }

    // TransferIQ: follow-up pulses to participants and their managers after a programme.
    const act = path.match(/^\/api\/tools\/transferiq\/activation(?:\/(send))?$/);
    if (act) {
      if (!hasAccess(plan, TOOL_PLAN.transferiq)) return json({ error: "upgrade_required", required: TOOL_PLAN.transferiq, name: "TransferIQ pulses" }, 403);
      if (!act[1] && method === "GET") return tiq.activationLibrary();
      if (act[1] && method === "POST") { const b = await needs(); return b.error ? json({ error: b.error }, 400) : await tiq.activationSend({ ...ctx, body: b.value }); }
      return json({ error: "method_not_allowed" }, 405);
    }
    const tq = path.match(/^\/api\/tools\/transferiq\/programs(?:\/([0-9a-f-]{36})(?:\/(send|results))?)?$/);
    if (tq) {
      if (!hasAccess(plan, TOOL_PLAN.transferiq)) return json({ error: "upgrade_required", required: TOOL_PLAN.transferiq, name: "TransferIQ pulses" }, 403);
      const [, id, act] = tq;
      if (!id && method === "GET") return await tiq.listPrograms(ctx);
      if (!id && method === "POST") { const b = await needs(); return b.error ? json({ error: b.error }, 400) : await tiq.createProgram({ ...ctx, body: b.value }); }
      if (id && !act && method === "GET") return await tiq.getProgram({ ...ctx, id });
      if (id && act === "results" && method === "GET") return await tiq.results({ ...ctx, id });
      if (id && act === "send" && method === "POST") { const b = await needs(); return b.error ? json({ error: b.error }, 400) : await tiq.send({ ...ctx, id, body: b.value }); }
      return json({ error: "method_not_allowed" }, 405);
    }

    // Declarative calculators: one set of routes for every definition in tools/calc/registry.js.
    const cv = path.match(/^\/api\/tools\/calc\/([a-z0-9-]+)\/(info|calculate|runs)(?:\/([0-9a-f-]{36}))?$/);
    if (cv) {
      const def = CALCS[cv[1]];
      if (!def) return json({ error: "not_found" }, 404);
      if (!hasAccess(plan, TOOL_PLAN[def.key])) return json({ error: "upgrade_required", required: TOOL_PLAN[def.key], name: def.name }, 403);
      const c = { ...ctx, def };
      if (cv[2] === "info" && method === "GET") return calc.info(c);
      if (cv[2] === "runs" && method === "GET") return cv[3] ? await calc.get({ ...c, id: cv[3] }) : await calc.list(c);
      if ((cv[2] === "calculate" || cv[2] === "runs") && method === "POST" && !cv[3]) {
        const b = await needs();
        if (b.error) return json({ error: b.error }, 400);
        return cv[2] === "calculate" ? calc.calculate({ ...c, body: b.value }) : await calc.save({ ...c, body: b.value });
      }
      return json({ error: "method_not_allowed" }, 405);
    }

    // Free teasers: open to every signed-in plan, stateless, headline results only.
    if (method === "GET" && path === "/api/tools/derailment/teaser/questions") return derailment.teaserQuestions();
    if (method === "POST" && path === "/api/tools/derailment/teaser") { const b = await needs(); return b.error ? json({ error: b.error }, 400) : derailment.teaser({ body: b.value }); }
    if (method === "POST" && path === "/api/tools/roi/preview") { const b = await needs(); return b.error ? json({ error: b.error }, 400) : roi.preview({ body: b.value }); }

    const tool = path.match(/^\/api\/tools\/(derailment|mirror|roi)\//)?.[1];
    if (tool && !hasAccess(plan, TOOL_PLAN[tool])) return json({ error: "upgrade_required", required: TOOL_PLAN[tool] }, 403);

    const get = (p) => method === "GET" && path === p;
    const post = (p) => method === "POST" && path === p;
    const sessionPost = method === "POST" && path.match(/^\/api\/tools\/mirror\/session\/([12])$/);

    if (get("/api/tools/derailment/questions")) return derailment.questions(ctx);
    if (get("/api/tools/derailment/latest")) return await derailment.latest(ctx);
    if (get("/api/tools/mirror/questions")) return mirror.questions(ctx);
    if (get("/api/tools/mirror/report")) return await mirror.report(ctx);
    if (get("/api/mirror/invites")) return await johari.listInvites(ctx);
    if (get("/api/tools/roi/runs")) return await roi.list(ctx);
    const runGet = method === "GET" && path.match(/^\/api\/tools\/roi\/runs\/([0-9a-f-]{36})$/);
    if (runGet) return await roi.get({ ...ctx, id: runGet[1] });

    if (post("/api/tools/roi/calculate") || post("/api/tools/roi/runs")) {
      const b = await needs();
      if (b.error) return json({ error: b.error }, 400);
      return path.endsWith("/calculate") ? roi.calculate({ body: b.value }) : await roi.save({ ...ctx, body: b.value });
    }

    if (post("/api/tools/derailment/followups") || post("/api/tools/derailment/submit") || sessionPost || post("/api/mirror/invites")) {
      const b = await needs();
      if (b.error) return json({ error: b.error }, 400);
      const c = { ...ctx, body: b.value };
      if (path.endsWith("/followups")) return derailment.followups(c);
      if (path.endsWith("/submit")) return await derailment.submit(c);
      if (sessionPost) return await mirror.saveSession({ ...c, session: Number(sessionPost[1]) });
      return await johari.createInvites(c);
    }
    return json({ error: "not_found" }, 404);
  } catch (err) {
    console.error("api_error", err?.message); // message only: never log request bodies, tokens or emails
    return err?.message === "airtable_busy" ? json({ error: "busy" }, 503, { "retry-after": "5" }) : json({ error: "server_error" }, 500);
  }
}
