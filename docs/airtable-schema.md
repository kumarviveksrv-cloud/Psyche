# Airtable schema (base: Virorah Psyche, appgZ50t8tF7QdJ1P)
Every row is keyed by `clerk_user_id`. The Worker adds that filter to every query; the browser never talks to Airtable.

| Table | Purpose |
| --- | --- |
| Users | Clerk-synced profile, plan, plan source, renewal date (plan_renews_on), renewal_reminded_for |
| Assessment_Results | One row per sitting for all assessments (mirror, derailment, psych_safety, eq_profiler, team_dynamics, change_readiness, growth_mindset, coaching_readiness, maturity) |
| Calculator_Runs | Saved inputs/outputs for tna, roi, heatmap, program_designer, budget, simulator, content_estimator |
| Action_Plans | IDP, 30-60-90, Leadership Blueprint (template generated, user editable) |
| Scenario_Runs | Difficult-conversation scenario trainer attempts |
| Coaching_Progress | Self-coaching modules and Outcome Tracker T0 / T6wk / T12wk |
| Johari_Invites | 360 invites, hashed tokens, no responder login |
| TransferIQ_Pulses | MTRS and 30-60-90 pulses |
| Programs | LDE programs (FTM, MDP, LDP, IDP) |
| Workspaces, Workspace_Members | Team plan; aggregates only for groups of 5 or more |
| Billing_Events | Razorpay and Dodo webhooks, idempotent by event_id. Also holds status, payment_id, plan, cycle and plan_until for each payment |
| Downloads | Log of generated PDF, Excel, Word artifacts |

Design note: results from all assessments share one table with a `tool` field. Twenty per-tool tables would be unmanageable and the Airtable record cap is per base.

Johari_Invites also holds `owner_display_name` (the name the owner typed for the invite, unverified) so the responder page can say who is asking.

Retention of responder emails: `Johari_Invites.responder_email` and `Pulse_Invites.responder_email` are blanked by the daily cron (`src/lib/purge.js`) 30 days after `expires_on`. In Johari_Invites the responder's `answers_json` sits on the same row as the email until then; after the purge the ratings cannot be tied to a person. Pulse answers are stored separately in TransferIQ_Pulses with no identity.
