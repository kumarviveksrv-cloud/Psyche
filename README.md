# Virorah Psyche
Individual-first L&D and org-psychology platform. No runtime AI: all reports come from a rule engine and a pre-written content matrix.

Stack: Cloudflare Workers (static assets + API), Clerk, Airtable (server-side only), Resend, Razorpay, Dodo.
Rule: the browser never holds an Airtable or payment secret. All data calls go through `/api/*`.
