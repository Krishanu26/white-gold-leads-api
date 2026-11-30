# Task 1 video walkthrough outline (5–10 minutes)

Keep your camera on for the whole recording, as requested in the assessment brief. Speak naturally and use your own words. Do not show `.env.local`, the Supabase service-role key, or the API key in a screen recording. When demonstrating requests, type the key through a hidden environment variable or Postman secret.

## Suggested 7-minute flow

1. **Introduction (0:00–0:40):** “Hi, I'm Krishanu Jana. I'm a 2026 Computer Science and Engineering graduate. I've worked with Python, Flask, databases and backend project development. This is my Leads API assessment.”
2. **Live API (0:40–2:30):** Show one successful POST, GET list with filters, GET by ID, and PATCH adding a note/changing status.
3. **Intentional failures (2:30–3:20):** Show a request with no `x-api-key` (401) and invalid input (400). Optionally show a duplicate phone (409).
4. **Code and database (3:20–4:50):** Explain route handlers, Zod validation, the server-only Supabase client, the `leads` and `lead_notes` tables, indexes and the SQL `patch_lead` function.
5. **Design decisions (4:50–5:50):** Explain phone normalization and duplicate prevention, note history, pagination and the allowed status transitions.
6. **AI usage (5:50–6:30):** Say that ChatGPT helped with scaffolding, code review and tests. Give a concrete correction: the phone parser can accept a number with an extension while E.164 output drops the extension, so the API rejects extensions and has a regression test. Also explain why notes use separate rows and duplicate protection is enforced in PostgreSQL.
7. **Next improvements (6:30–7:00):** Mention per-agent authentication, rate limiting, audit logging, monitoring and cursor pagination.

Before recording, test each request against the deployed URL and make sure the API key is not visible in the recording.
