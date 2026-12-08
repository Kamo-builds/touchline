# Put Touchline online using free plans

This version can run on Render Free with Supabase Free for its database and Google sign-in. It uses the hosting address that Render provides, so a purchased domain and an email delivery service are not needed. Keep both services on their Free plans. This is a portfolio setup within their free usage limits, not a promise of unlimited hosting.

Your earlier SQLite version still works locally. The hosted mode uses a new online database; it does not automatically transfer existing local accounts or saved data. Google accounts get a new player or scout workspace the first time they sign in. Returning users keep that workspace even if they select the other role on the sign-in screen.

## 1. Update the GitHub files

Extract this ZIP. Open the inner `Touchline` folder and upload its contents to the existing `Kamo-builds/touchline` repository, keeping the folders intact. Commit the changes with `Prepare Touchline for free hosting`.

The root should include `package.json`, `start.mjs`, `Dockerfile` and `render.yaml`. It should also contain `services`, `dist`, `docs` and `supabase` folders. Do not upload the ZIP itself or place everything inside an extra `Touchline` folder. Upload the included `.env.example`, `.gitignore` and `.dockerignore`, but never a completed `.env` file.

## 2. Create the free Supabase project

1. Open https://supabase.com/dashboard and sign in, using GitHub if you prefer.
2. Create an organisation on the **Free** plan and a project called **Touchline**.
3. Choose a region near the Render region you intend to use. Set and securely save the database password.
4. Wait for the database to become ready.
5. Open **SQL Editor**, create a new query, paste all of `supabase/setup.sql`, and run it.
6. In the project's settings, locate its **Project URL** and server-side **secret key** (or legacy **service_role** key). Keep the key private. The app accepts either key type through `SUPABASE_SERVICE_ROLE_KEY`.

The SQL creates three tables and enables row-level security. Public and signed-in browser clients have no direct permissions on them. Only the server uses the privileged key, and the server checks workspace and ownership permissions before returning information.

## 3. Create the Render web service

1. Open https://dashboard.render.com and sign in with GitHub.
2. Choose **New → Web Service** and connect `Kamo-builds/touchline`.
3. Select the `main` branch. Leave the root directory blank.
4. Use **Docker** as the runtime. The Dockerfile starts all the app's services together.
5. Select the **Free** instance. Do not add a disk, a paid database or a paid workspace plan.
6. Add these environment variables before deploying:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `AUTH_PROVIDER` | `google` |
| `STORAGE_BACKEND` | `supabase` |
| `APP_ORIGIN` | Your exact Render HTTPS address, without a trailing slash |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase server-side secret or legacy service_role key |
| `SERVICE_KEY` | A randomly generated value of at least 32 characters |

Render supplies `PORT`; leave the four internal service ports at their defaults. The health check path is `/health`. Do not enter the service key or Supabase key in your README, frontend files or screenshots.

To generate `SERVICE_KEY` in Windows PowerShell without installing another program:

```powershell
$touchlineBytes = New-Object byte[] 32
$touchlineRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$touchlineRng.GetBytes($touchlineBytes)
[Convert]::ToBase64String($touchlineBytes)
$touchlineRng.Dispose()
```

If Render has not displayed your final address yet, use an HTTPS placeholder for `APP_ORIGIN` to create the service, then replace it with the actual assigned address and redeploy before using sign-in. The included `render.yaml` is an alternative Blueprint configuration with `plan: free`; using the manual form above does not require a Blueprint.

## 4. Set up Google sign-in

1. In Supabase, open **Authentication → Sign In / Providers → Google**. Copy the callback URL displayed there. It normally ends in `/auth/v1/callback`.
2. Open https://console.cloud.google.com and create a project called **Touchline**. This setup uses Google Auth Platform for sign-in; it does not require provisioning a paid compute service.
3. Open **Google Auth Platform** and complete the app's basic branding and support contact details. Choose an external audience for users outside an organisation.
4. Use only the basic `openid`, email and profile scopes. Touchline does not need access to Gmail, Drive or other Google data.
5. Under **Clients**, create an OAuth client of type **Web application**.
6. Add your Render origin under **Authorised JavaScript origins**. Under **Authorised redirect URIs**, paste the **Supabase callback URL** from step 1, not the Touchline callback below.
7. Copy the client ID and client secret into Supabase's Google provider settings, enable the provider and save. The Google secret belongs in Supabase, not GitHub.
8. In Supabase **Authentication → URL Configuration**, set **Site URL** to your Render origin and add this exact redirect URL, replacing the hostname:

```text
https://your-service.onrender.com/api/auth/google/callback
```

9. Disable the email/password provider in Supabase for this Google-only deployment.
10. If your Google app is in **Testing**, add the Google accounts you will test with as test users. Before sharing with everyone, review Google's audience/publishing requirements and move it to production when ready. Branding or additional scopes may involve further review. Do not purchase a domain or upgrade a plan just to continue this guide.

Without a custom auth domain, Google's consent screen may show your Supabase project hostname. That is expected for this setup.

## 5. Check the hosted app

- Open the Render address and check that the directory loads.
- Sign in with one Google account as a player. Save a private draft, reload, and confirm it remains private in a separate signed-out window.
- Complete and publish the profile. Confirm it appears in the public directory.
- Use a different Google account as a scout. Save a private note and send the registered player a future trial invitation.
- Return to the player account and accept the invitation. Notifications may take about 30 seconds to appear, plus the page refresh interval.
- Restart the Render service and confirm that the profile, note and invitation remain. Sign out and check that the old session no longer works.

The sample players are fictional. They cannot receive invitations. Trials produce in-app notifications only; they do not send emails or text messages. A scout account is a self-selected workspace, not verification of the person's professional credentials.

## Free-plan limits

As checked on 8 December 2026, Render Free sleeps after 15 minutes without incoming activity. The first request after that can take longer. Its local files do not persist across restarts, so this deployment keeps account and application data in Supabase instead.

Supabase Free currently includes a 500 MB database, 50,000 monthly active users and 5 GB egress, with up to two active projects. Projects can pause after a week of inactivity. If paused, resume the project in its dashboard. Stay within the free limits and do not enable paid upgrades. If a provider requires payment verification during signup, stop and review the requirement before entering card details.

Run one Render instance for this portfolio app. State updates use revision checks to reject conflicting saves rather than silently overwriting them. The application stores each service's state as one JSON document, which is suitable for this small prototype, not a large public platform. Keep an eye on database and bandwidth usage as records accumulate.

## Backups and verification

In hosted mode, `npm run backup` exports the application tables to a local JSON file. Treat it as private: it can include names and scouting notes. This is not a full Supabase Auth backup and does not recreate Google identities or active sessions. Keep separate backups before changing the database; do not rely on free hosting as your only copy.

Automated tests cover the local mode and an emulated Supabase API, including Google callback binding, immutable roles, profile ownership, persistence across restarts, expired sessions, conflicts and outages. The live Google consent flow and actual Supabase database must still be checked after your accounts are configured. No production account has been deployed by preparing this ZIP.

Official references:

- https://render.com/docs/free
- https://supabase.com/pricing
- https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- https://supabase.com/docs/guides/auth/sessions/pkce-flow
