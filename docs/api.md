# Worker API

All routes are JSON. Authenticated routes need `Authorization: Bearer <Clerk session token>`. Plan is read from the token, never from the request.
Errors are `{ "error": "<code>" }`. Server faults return a bare `server_error`; details go to logs only.

| Method and path | Auth | Purpose |
| --- | --- | --- |
| GET `/api/health` | none | Liveness |
| GET `/api/me` | login | User id and plan |
| GET `/api/tools/derailment/questions` | login | 12 scenarios (no archetype info) |
| POST `/api/tools/derailment/followups` | login | `{scenarios}` returns the 4 count items for this person |
| POST `/api/tools/derailment/submit` | login | `{scenarios, counts}` scores, saves, returns the report |
| GET `/api/tools/derailment/latest` | login | Latest saved report (rebuilt from stored scores) |
| POST `/api/tools/roi/calculate` | login (free) | Phillips or Kirkpatrick inputs; returns computed outputs. Stateless, nothing stored |
| POST `/api/tools/roi/runs` | login (free) | Saves a run (inputs validated, outputs recomputed server-side). Max 50 per person, then 429 `limit_reached` |
| GET `/api/tools/roi/runs` | login (free) | Saved runs, newest first, with headline result |
| GET `/api/tools/roi/runs/<id>` | login (free) | One saved run, scoped to the caller; outputs recomputed from stored inputs |
| GET `/api/tools/survey/<tool>/questions` | login (plan per tool) | Items and scale for a questionnaire tool. Never includes scoring or advice |
| POST `/api/tools/survey/<tool>/submit` | login (plan per tool) | `{answers, context?}` all items required; scores, saves, returns the report. Max 20 sittings per tool |
| GET `/api/tools/survey/<tool>/latest` | login (plan per tool) | Latest report, rebuilt from stored scores |

| GET/POST `/api/tools/transferiq/programs` | login (Professional) | List or add a follow-up programme (max 20) |
| GET `/api/tools/transferiq/programs/<id>` | login (Professional) | Programme with sent and reply counts per check-in |
| POST `/api/tools/transferiq/programs/<id>/send` | login (Professional) | Emails one-time links to participants and their managers for a 30, 60 or 90 day check-in (max 50 people) |
| GET `/api/tools/transferiq/programs/<id>/results` | login (Professional) | Aggregates by check-in and role. Groups under 5 replies are withheld |
| GET/POST `/api/pulse/<token>` | public, token | Responder form and submit. Responses store no name, email or token |
| GET `/api/tools/studio` | login (Professional) | The eight Self-Coaching Studio modules and the caller's saved answers |
| PUT `/api/tools/studio/<m1..m8>` | login (Professional) | Saves the caller's answers for one module (one Coaching_Progress record per module, upserted) |
| GET `/api/tools/calc/<tool>/info` | login (plan per tool) | Form schema, intro and example for a calculator |
| POST `/api/tools/calc/<tool>/calculate` | login (plan per tool) | Validates against the schema and returns display blocks. Stateless |
| POST `/api/tools/calc/<tool>/runs` | login (plan per tool) | Saves a run (max 50 per tool, then 429 `limit_reached`) |
| GET `/api/tools/calc/<tool>/runs` and `/runs/<id>` | login (plan per tool) | Saved runs, scoped to the caller; outputs recomputed from stored inputs |

Calculators are data too: add a file in `src/tools/calc/` (form schema plus `compute` returning display blocks), register it, map its plan and add a catalog row. Tools: tna, budget, program, content.

Questionnaire tools are data: add a file in `src/tools/survey/defs/`, register it in `registry.js`, map its stored key and plan, and add a row to `public/catalog.js`. Tools: ld-maturity, psych-safety, change-readiness, growth-mindset, team-dynamics, coaching-readiness.
| GET `/api/tools/mirror/questions?session=1\|2` | login | 8 dimensions, home (1) or work (2) wording |
| POST `/api/tools/mirror/session/1\|2` | login | `{answers: {dimension: 1..5}}` saves or replaces that session |
| GET `/api/tools/mirror/report` | login | Gaps, hidden self, blueprint, Johari (after 3 responses) |
| POST `/api/mirror/invites` | login | `{fromName, emails[3..5]}` creates single-use links and emails them |
| GET `/api/mirror/invites` | login | Masked emails with status. Never returns tokens or answers |
| GET `/api/respond/:token` | token | Questions for a responder (wording about the owner) |
| POST `/api/respond/:token` | token | `{answers}` submits once; the link then stops working |
| POST `/api/webhooks/clerk` | Svix signature | Clerk `user.created` / `user.updated` upsert one Users row (email, name; plan `free` on create only). Needs secret `CLERK_WEBHOOK_SECRET` |

## Invite rules
- Needs the owner's work session (Mirror session 2) first.
- 3 to 5 distinct valid emails per request, at most 10 invited per rolling 30 days, no repeat addresses.
- Token: 256 random bits, only its SHA-256 is stored, link works once and expires after 21 days.
- Individual responses are never shown to the owner. Johari appears only once 3 responses are in.
- If the email send fails, the new invites are marked expired so no live link exists for an email that never went out.
- Responder pages use the link `APP_ORIGIN/respond/<token>` (UI not built yet).

## Known gaps
- Erasure runs inside a 45-call budget per request (Cloudflare subrequest limit). A very large account returns `complete:false` and the Account page repeats the call. A Clerk-originated `user.deleted` that runs out of budget is not retried automatically, so check Airtable for leftovers after bulk deletions.
- Export lists at most 100 rows per table.
- No rate limit on `/api/respond/*`. Well-formed random tokens each cost one Airtable query, so a flood could use up Airtable's ~5 requests per second per base. Add a Cloudflare rate-limiting rule on that path.
- The invite sender name is typed by the owner and is not verified. The email says so, and the 10 per 30 days cap limits abuse. Better: use the verified account email once the Clerk session token carries it.

## Email
Invites are sent from `psyche@virorah.com` with reply-to `info@virorah.com`. Override with the `EMAIL_FROM` and `EMAIL_REPLY_TO` variables.

## Account (DPDPA)
- `GET /api/me/export`: JSON download of everything held about the caller (token hashes removed; anonymous TransferIQ responses are not personal data and are excluded).
- `DELETE /api/me` body `{"confirm":"DELETE"}`: erases the caller's rows in Assessment_Results, Calculator_Runs, Action_Plans, Scenario_Runs, Coaching_Progress, Downloads, Johari_Invites, Pulse_Invites, Programs (with their TransferIQ_Pulses and Pulse_Invites), Workspaces and Workspace_Members, then Users, then deletes the Clerk user with `CLERK_SECRET_KEY`. Billing_Events are kept for tax and audit with `clerk_user_id` set to `erased` and `payload_json` blanked. 400 without confirmation, 202 `complete:false` if more calls are needed, 502 if the data is gone but Clerk removal failed (repeat the call).
- Clerk `user.deleted` webhook runs the same erasure. Responders' emails sit in invites the owner created, so they are erased with the owner. Anonymous pulse responses are deleted with their programme.


## Billing (test mode until the keys are swapped)

Plans are sold as one-time payments for a period. Nothing renews automatically. Prices live in `src/billing/catalog.js` (INR includes GST); the browser never sends an amount.

| Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/billing/plans` | none | Price list, tool plan table, which currencies are open. Rupees only for visitors in India (Cloudflare country), otherwise USD. |
| `POST /api/billing/checkout` | Clerk | Body `{plan, cycle, currency?}`. Returns `{url, currency}`: a Razorpay Payment Link (INR) or a Dodo checkout (USD). 400 invalid or `inr_unavailable`, 403 `role_required`, 409 `downgrade_not_allowed`, 503 `payments_not_configured`, 502 `gateway_unavailable`. |
| `POST /api/webhooks/razorpay` | HMAC-SHA256 hex in `X-Razorpay-Signature` | `payment_link.paid` grants, `refund.processed` reverts. Idempotent by `X-Razorpay-Event-Id`. |
| `POST /api/webhooks/dodo` | Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`) | `payment.succeeded` grants, `refund.succeeded` reverts. |

How access works: a verified payment writes `plan` and `plan_until` (epoch seconds) to the user's Clerk public metadata. The session token carries both (`session.claims.metadata`), and `effectivePlan` treats a plan whose `plan_until` has passed as `free`, so expiry needs no job. No `plan_until` means a plan granted by hand that does not expire.

Rules the webhook code follows (`src/billing/process.js`):
- The paid amount must equal the catalog price (Razorpay). Dodo is matched by product id (`DODO_PRODUCTS`) because Dodo can add tax or convert currency.
- Renewing the same plan adds time after the current end date. Moving up a tier converts unused time at the ratio of the two annual prices. Paying for a lower plan while a higher one is active, a purchase over a hand-granted plan, a partial refund and a refund after later payments are all parked as `needs_review` and change nothing.
- The end date is stored on the Billing_Events row before the Clerk write, so a retry never extends twice.
- Refunds are issued by the founder in the gateway dashboard. A full refund of the latest payment restores the plan and end date the person had before it.

Billing_Events.status values: `received`, `granting`, `granted`, `refunded`, `reverted`, `ignored`, `needs_review`. Filter Airtable on `needs_review` to see anything that needs a human.

A daily job (03:30 UTC) emails people whose plan ends in 28 to 30 days, once per period (`Users.renewal_reminded_for`).

Secrets and variables: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `DODO_API_KEY`, `DODO_WEBHOOK_SECRET`, `DODO_PRODUCTS` (JSON map of `plan:cycle` to Dodo product id), `DODO_ENV` (`test` or `live`, default test).

## Manager Activation Library (Professional)
- `GET /api/tools/transferiq/activation` returns the 5 moments and the 10 programme types with their 5 fixed prompts each (content in `src/tools/transferiq/activation.js`).
- `POST /api/tools/transferiq/activation/send` body `{type, moment, fromName, programme, managers:[{email, who?}]}` (max 50) emails each manager the prompt for that moment. Nothing is stored, so manager emails are never kept.
