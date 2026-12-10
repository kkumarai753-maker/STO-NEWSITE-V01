# Move sunrisetechorigin.com to its own Vercel account

This guide sets up the website, the backend (database + admin panel) and the
domain on a **new Vercel account** that hosts only this site, so it never
competes with the other projects for build time or limits.

You will end up with two Vercel projects in the new account:

| Project | Root Directory | What it is |
| --- | --- | --- |
| `sto-backend` | `backend` | The API and database: enquiries, feedback, careers, admin logins |
| `sto-website` | `frontend` | The website and the admin panel at `/admin` |

Plan about 45 minutes. The live site keeps running on the old account until
step 7, and the switch itself takes a few minutes.

---

## Before you start

- **Plan.** Vercel's free Hobby plan is for personal, non-commercial use. A
  company website should be on **Pro** (about USD 20 per month for one
  member). Pro also gives far higher limits for builds, bandwidth and
  functions.
- **GitHub.** Sign in to the new Vercel account with GitHub, or connect
  GitHub after signing up. The account must be able to see
  `kkumarai753-maker/STO-NEWSITE-V01`.
- **Two secrets to create now.** Use a password manager to generate two long
  random values (at least 32 characters, letters and numbers). Keep them in
  the password manager only; never send them in chat or email.
  - `API_KEY`: lets the website talk to the backend.
  - `CRON_SECRET`: protects the daily clean-up job.
- **Your admin login.** Choose the email and a strong password for the first
  admin account (at least 8 characters, with letters and numbers).

---

## Step 1. Create the account

1. Go to vercel.com and sign up with the new email address.
2. Choose the Pro plan (see above) and name the team, e.g. "Sunrise Tech Origin".

## Step 2. Create the backend project

1. **Add New → Project**, pick `STO-NEWSITE-V01` from GitHub.
2. Project name: `sto-backend`.
3. **Root Directory: `backend`**. Vercel detects FastAPI by itself.
4. Do not deploy yet. Open **Environment Variables** and add (Production):

   | Name | Value |
   | --- | --- |
   | `ENVIRONMENT` | `production` |
   | `API_KEY` | the `API_KEY` secret you generated |
   | `AUTO_MIGRATE` | `true` |
   | `ADMIN_BOOTSTRAP_EMAIL` | your admin email |
   | `ADMIN_BOOTSTRAP_PASSWORD` | your admin password |
   | `ADMIN_BOOTSTRAP_NAME` | your name |
   | `TIMEZONE` | `Asia/Kolkata` |
   | `CRON_SECRET` | the `CRON_SECRET` secret you generated |

5. Click **Deploy**. The first deployment can fail because there is no
   database yet. That is expected; step 3 fixes it.

## Step 3. Add the database

1. Open the `sto-backend` project → **Storage** → **Create Database** →
   **Neon** (Postgres). Region: **Singapore** (closest to India). The
   backend and website already run in Vercel's Singapore region (`sin1`,
   set in their `vercel.json`), so they sit next to the database.
2. Connect it to `sto-backend` for all environments. Vercel adds
   `DATABASE_URL` automatically.
3. **Deployments → latest → Redeploy.**

On its first start the backend creates all tables, the 13 draft career roles
and your admin login. Check it worked: open
`https://sto-backend-<something>.vercel.app/api/v1/health` (the address is
on the project's overview page). It should show `{"status":"ok"}`.

## Step 4. Create the website project

1. **Add New → Project**, the same repository again.
2. Project name: `sto-website`.
3. **Root Directory: `frontend`**. Framework: Next.js (detected).
4. Environment Variables (Production):

   | Name | Value |
   | --- | --- |
   | `BACKEND_API_URL` | the backend address from step 3, e.g. `https://sto-backend-xxxx.vercel.app` (no slash at the end) |
   | `BACKEND_API_KEY` | the same `API_KEY` secret as the backend |
   | `NEXT_PUBLIC_SITE_URL` | `https://sunrisetechorigin.com` |
   | `SITE_ENV` | `production` |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | `918766803990` |
   | `NEXT_PUBLIC_PHONE_NUMBER` | `+918766803990` |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | `support@sunrisetechorigin.in` |

   Optional, add later if you want them:
   - `ANTHROPIC_API_KEY`: turns on the "Ask Sun" AI chat answers.
   - `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`: also email
     you each new enquiry (enquiries are saved in the admin panel either way).

5. **Deploy.**

## Step 5. Test on the vercel.app address

Before touching the domain, on the website's `.vercel.app` address:

1. Send a test message from **/contact** and from **/feedback**.
2. Open **/admin**, sign in with your admin email and password.
3. **Enquiries & feedback** should show both messages, each under its own
   tab. Change a status, then delete the test entries.
4. **Recruitment**: check the 13 roles are listed. Try **Add a new role**
   (leave it as Draft).

## Step 6. Remove the bootstrap password

In `sto-backend` → Settings → Environment Variables, **delete
`ADMIN_BOOTSTRAP_PASSWORD`** (and redeploy). It is only used while no admin
exists, but it should not stay stored. Change your password any time from the
admin panel: profile menu → Settings.

## Step 7. Move the domain

Do this when traffic is low; the site may be unreachable for a few minutes.

1. **Old account** → project `frontend` → Settings → Domains → remove
   `sunrisetechorigin.com` and `www.sunrisetechorigin.com`.
2. **New account** → `sto-website` → Settings → Domains → add both.
3. If Vercel asks you to verify ownership, add the TXT record it shows at
   your domain provider (where the DNS is managed). The existing A / CNAME
   records that point to Vercel stay the same.
4. Wait until both domains show **Valid Configuration**, then open
   https://sunrisetechorigin.com and repeat step 5 quickly.

## Step 8. Stop the old projects

So that one GitHub push no longer deploys in two places:

1. Old account → `frontend` and `backend` projects → Settings → Git →
   **Disconnect**. (Or delete those two projects once you are happy with the
   new setup.)
2. Leave the other websites in the old account as they are.

---

## Careers: switching on online applications

Online applications stay off until you choose to switch them on. Role
pages, "Add a new role" and Draft/Open/Closed work without this. To accept
applications with CV upload, add to `sto-backend` after reading `CAREERS.md`:

| Name | Value |
| --- | --- |
| `CAREERS_ENABLED` | `true` |
| `CAREERS_RETENTION_DAYS` | how long you keep applications, e.g. `180` |
| `CAREERS_PRIVACY_APPROVED` | `true` once you have reviewed `/careers/privacy` |
| `CAREERS_RETENTION_SCHEDULE_CONFIRMED` | `true` (the daily clean-up runs automatically on Vercel) |

CVs are stored privately in the database and deleted with their
application. The admin panel's Recruitment page shows which settings are
still missing.

## Day to day

- **Website changes**: pushing to `main` on GitHub deploys both projects.
- **Admin**: `https://sunrisetechorigin.com/admin`.
- **Roll back**: Vercel → project → Deployments → pick an earlier one →
  **Instant Rollback**.
- **Database backups**: Neon keeps point-in-time history; see its dashboard
  (Storage tab in Vercel).
