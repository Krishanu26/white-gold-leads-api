# Real Estate Leads API

Task 1 for the White & Gold AI Solutions Software Developer assessment. A REST API built with **Next.js Route Handlers, TypeScript, Supabase PostgreSQL and API-key authentication**.

## Run locally

Requirements: Node.js 22+ and a Supabase project.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local`.
3. In Supabase **SQL Editor**, run [`supabase/migrations/001_create_leads.sql`](supabase/migrations/001_create_leads.sql).
4. In `.env.local`, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server-side only), and `API_KEY`. Generate a strong API key with `npm run generate:api-key`.
5. Run `npm run dev`; the local API base URL is `http://localhost:3000`.

Never commit `.env.local`, the Supabase service-role key, or the API key. The service-role key is only used by server-side code. RLS is enabled and no public table policies are created.

## API

Every request must include `x-api-key: YOUR_API_KEY`. All responses use `{ "success": true, "data": ... }` or `{ "success": false, "error": ... }`. The examples below use `BASE_URL` and `API_KEY` shell variables.

| Method and path | Purpose | Success |
|---|---|---|
| `POST /api/leads` | Create a lead | `201` |
| `GET /api/leads?status=new&source=website&page=1&limit=20` | Filter and paginate leads | `200` |
| `GET /api/leads/:id` | Get a lead and its notes | `200` |
| `PATCH /api/leads/:id` | Change status and/or append a note | `200` |

**Create**

```bash
curl -X POST "$BASE_URL/api/leads" -H "x-api-key: $API_KEY" -H "Content-Type: application/json" \
  -d '{"name":"Alex Morgan","phone":"(416) 234-5678","email":"alex@example.com","source":"website","budget":650000,"looking_for":"3-bed detached in Brampton"}'
```

Example response (`201`; phone is normalized to Canadian E.164):

```json
{"success":true,"data":{"id":"<uuid>","name":"Alex Morgan","phone":"+14162345678","email":"alex@example.com","source":"website","budget":650000,"looking_for":"3-bed detached in Brampton","status":"new","created_at":"<timestamp>","updated_at":"<timestamp>"}}
```

**List**

```bash
curl "$BASE_URL/api/leads?status=new&source=website&page=1&limit=20" -H "x-api-key: $API_KEY"
```

Example response (`200`):

```json
{"success":true,"data":{"leads":[{"id":"<uuid>","name":"Alex Morgan","phone":"+14162345678","source":"website","status":"new"}],"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}}}
```

**Get one**

```bash
curl "$BASE_URL/api/leads/<uuid>" -H "x-api-key: $API_KEY"
```

Example response (`200`):

```json
{"success":true,"data":{"lead":{"id":"<uuid>","name":"Alex Morgan","phone":"+14162345678","source":"website","status":"new"},"notes":[]}}
```

**Patch** — send either field or both. Notes are appended to the interaction history.

```bash
curl -X PATCH "$BASE_URL/api/leads/<uuid>" -H "x-api-key: $API_KEY" -H "Content-Type: application/json" \
  -d '{"status":"contacted","note":"Called the customer; follow-up planned for Friday."}'
```

Example response (`200`):

```json
{"success":true,"data":{"lead":{"id":"<uuid>","status":"contacted"},"notes":[{"id":"<note-uuid>","lead_id":"<uuid>","note":"Called the customer; follow-up planned for Friday.","created_at":"<timestamp>"}]}}
```

## Assumptions and design decisions

- **Duplicates:** phone is parsed as a valid Canadian number and stored in E.164 format. A unique database constraint makes duplicate prevention race-safe; a repeated phone returns `409 DUPLICATE_LEAD`. Email is not unique because people may share one.
- **Status lifecycle:** `new -> contacted -> qualified -> closed_won`; active statuses may instead move to `closed_lost`. `closed_won` and `closed_lost` are terminal. Repeating the current status is idempotent. The authoritative check runs inside a PostgreSQL function with `SELECT ... FOR UPDATE`; `src/lib/leads/status.ts` mirrors the rules for unit tests.
- **Notes:** stored as separate `lead_notes` rows with timestamps, preserving the interaction history. A lead update and note insertion happen in one database transaction.
- **Errors:** `400` invalid JSON/fields/query/ID; `401` missing or incorrect API key; `404` unknown lead; `409` duplicate phone or invalid transition; `503` missing server configuration; `500` unexpected server/database error. Error responses do not expose secrets or stack traces.
- **Pagination:** default `page=1`, `limit=20`, maximum `limit=100`; database-side filters, exact count, newest-first ordering with an ID tie-breaker and indexes make pagination deterministic without fetching all leads.
- **Phone assumptions:** only valid Canadian numbers are accepted; numbers are stored in E.164 format. Extensions and non-Canadian numbers are rejected.

## Tests, deployment and review

- `npm test` — Vitest unit and route-handler tests (including invalid inputs, authentication, duplicates, missing leads and invalid status transitions).
- `npm run typecheck` — TypeScript check. `npm run build` — production build. `npm run check` runs all three.
- A Postman collection is provided at [`postman/Leads-API.postman_collection.json`](postman/Leads-API.postman_collection.json). Set `baseUrl` and `apiKey` before running it.
- Deploy the public GitHub repository to Vercel. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `API_KEY` as server-side Vercel environment variables, deploy, then smoke-test all four routes against the public URL. Keep the repository and deployment available for at least one week.

## AI use and limitations

ChatGPT was used to assist with project scaffolding, implementation review, test planning and documentation. During review, I caught an edge case in phone normalization: a parser can accept a number with an extension while its E.164 output omits that extension. Silently storing the normalized value would lose information, so this API explicitly rejects extensions and includes a regression test. Notes are stored as separate `lead_notes` rows to preserve each agent update and timestamp. Duplicate protection and status-transition enforcement run in PostgreSQL, where a unique constraint and row lock protect against concurrent requests. I will run the dependency install, test suite and production build before submitting. Further production improvements could include per-agent authentication/authorization, rate limiting, audit logging, monitoring, soft deletion and cursor pagination.
