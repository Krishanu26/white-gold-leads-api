# Task 1 — Local setup and deployment guide (Windows)

This guide is for the supplied `leads-api` project. It does not contain any real credentials. Do not send passwords, Supabase keys or your API key in chat or commit them to GitHub.

## A. Prepare the project on your PC

1. Extract the ZIP file to a folder such as `C:\Projects\leads-api`.
2. Open PowerShell in that folder.
3. Confirm Node.js is 22 or newer: `node --version`.
4. Install packages: `npm install`.
5. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env.local
   ```

6. Generate the API key:

   ```powershell
   npm run generate:api-key
   ```

   Copy the printed 64-character hex value. Keep it private. You will use the same value for the local `API_KEY` and later for Vercel's `API_KEY`.

## B. Create and configure Supabase

1. Sign in to Supabase and create a new project on a free tier.
2. Open the project's SQL Editor.
3. Open `supabase/migrations/001_create_leads.sql` from this repository, copy the complete SQL and run it once in the new project.
4. In the Supabase project settings, copy the Project URL and the server-side `service_role` key. The exact location of the key may be shown under API Keys or Connect, depending on the dashboard layout.
5. Edit `.env.local` and set:

   ```dotenv
   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_SECRET
   API_KEY=YOUR_64_CHARACTER_RANDOM_KEY
   ```

   Do not add `NEXT_PUBLIC_` to either secret. Do not paste the service-role key into browser code, screenshots or the GitHub repository.

## C. Run locally and verify

In PowerShell:

```powershell
npm run typecheck
npm test
npm run build
npm run dev
```

Keep the development server open. In a second PowerShell window, set variables for your local smoke test:

```powershell
$BaseUrl = "http://localhost:3000"
$ApiKey = "YOUR_64_CHARACTER_RANDOM_KEY"
$Headers = @{ "x-api-key" = $ApiKey }
```

Create one test lead using a Canadian phone number you control or a designated test number accepted by the phone-number validator. Avoid using a real customer's information:

```powershell
$Body = @{
  name = "Assessment Test Lead"
  phone = "416-234-5678"
  email = "assessment@example.com"
  source = "website"
  budget = 650000
  looking_for = "3-bed detached in Brampton"
} | ConvertTo-Json

$Created = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/leads" -Headers $Headers -ContentType "application/json" -Body $Body
$LeadId = $Created.data.id
$Created | ConvertTo-Json -Depth 10
```

Use that ID for the remaining tests:

```powershell
Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/leads?status=new&source=website&page=1&limit=20" -Headers $Headers
Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/leads/$LeadId" -Headers $Headers

$Patch = @{ status = "contacted"; note = "Called the customer; follow-up planned." } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "$BaseUrl/api/leads/$LeadId" -Headers $Headers -ContentType "application/json" -Body $Patch
```

For failure demonstrations, send one request without `$Headers` (expect `401`) and one POST with an invalid email (expect `400`). Submitting the same normalized phone a second time should return `409`.

The same requests are available in `postman/Leads-API.postman_collection.json`. Set `baseUrl` and `apiKey` collection variables before running the requests. Run the create request once before the get/patch requests so the collection saves the returned `leadId`.

## D. Publish a public GitHub repository

1. Create an empty repository on GitHub named `white-gold-leads-api` and set its visibility to **Public**. Do not initialize it with a README, license or `.gitignore`, because those files are already in this project.
2. From the project folder, run:

   ```powershell
   git init
   git add .
   git status
   ```

3. Inspect `git status`. Confirm `.env.local`, any `.env` file, `node_modules`, `.next`, and `.vercel` are not staged. Then commit:

   ```powershell
   git commit -m "Build real estate leads REST API"
   git branch -M main
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/white-gold-leads-api.git
   git push -u origin main
   ```

4. Open the repository on GitHub and confirm it is public. Leave it public through the review period. The GitHub Actions workflow runs typecheck, tests and the production build on pushes and pull requests.

If a secret was ever committed, removing it in a later commit is not enough; rotate the secret and clean the exposed history before making the repository public.

## E. Deploy to Vercel

1. Sign in to Vercel and import the public `white-gold-leads-api` GitHub repository.
2. Keep the detected Next.js framework settings unless Vercel reports a concrete issue.
3. Before deploying, add these environment variables in the Vercel project's settings:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `API_KEY`
4. Add them to the Production environment (and Preview only if you intend to test preview deployments). Never expose the values in build logs or screenshots.
5. Deploy. Copy the production deployment URL, for example `https://your-project.vercel.app`.
6. Repeat the successful POST, GET list, GET by ID and PATCH tests against this production URL. Also test missing/wrong API key, invalid data and duplicate phone. Check Supabase Table Editor to confirm rows were stored.
7. Keep the deployment live and repository public for at least one week after submission.

## F. Before emailing the recruiter

- Confirm the deployment URL is public and all four routes work against Supabase.
- Generate/check one working API key and include it in the email to the recruiter only. Do not put it in the public README, Postman export, GitHub issues or source code.
- Record a 5–10 minute video with your camera on for the entire recording. Demonstrate successful requests and at least two intentional failures, explain the database and request flow, status/duplicate choices, AI assistance and one concrete correction you made. Use `VIDEO_WALKTHROUGH.md` as a speaking outline.
- Replace every placeholder in `SUBMISSION_EMAIL_TEMPLATE.md`, especially your email address, Vercel URL, API key and video link.
- Email `yash@wngsolutions.tech` with subject `Task 1 – Krishanu Jana`.
