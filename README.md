# Touchline

## Free hosted version (v2.2)

Touchline now has a free hosting option using Render and Supabase, with Google sign-in. Profiles, private notes and invitations are stored online, so restarting the app does not remove them. Players and scouts choose their workspace when they first sign in, and that choice stays with their account.

Follow the [free hosting guide](docs/FREE_HOSTING.md) for this setup. It includes the database SQL, hosting settings and Google sign-in steps. It uses the free hosting address and does not need a purchased domain or an email service. Free-plan limits and inactive-service pauses still apply.

The setup and email/password instructions below describe the **local SQLite mode**. Use the linked guide for the Google/Supabase hosted mode. Existing local accounts are not automatically transferred. The Google sign-in flow still needs a live check once the hosting accounts are configured.


Touchline is a grassroots football application where players can share their profiles and scouts can keep private notes, send trial invitations and receive notifications. The local application uses four Node.js services behind an API gateway. Version 2 introduced individual accounts and SQLite storage, while version 2.1 improves how players and scouts use the application.

## What is new in version 2.1

- Your directory filters remain selected when you move to another screen or reload the same browser tab.
- Players can save an incomplete profile as a private draft and publish it when ready. A published profile can also be made private again without removing existing invitations.
- The profile checklist shows which details are still needed before publishing. Adding a video is optional.
- A warning appears before you leave unsaved profile changes or scouting notes.
- You can search, filter and sort trial invitations, with counts for each response status. Trials whose dates have passed are labelled and no longer accept responses.
- Navigation changes according to whether you are a player or scout. The phone layout includes changes to card readability and accessible controls.
- You can show or hide your password when signing in. Connection and saving messages also make it clearer what is happening.

## Start on Windows

1. Install Node.js 24 or later. You can check your version by entering `node --version` in Command Prompt.
2. Extract the ZIP into a new folder. Run the application from this folder, rather than from inside the ZIP.
3. Double-click `START_WINDOWS.bat` and keep the terminal open.
4. Open **http://localhost:4100**. Use this exact address because the application checks that changes come from its configured origin.
5. Choose **Sign in**, then **Create an account**. Select Player or Scout and enter your name, an email address and a password of at least 15 characters.
6. When running locally, open the newest `.txt` file in `data/mail`. Copy its complete verification URL into your browser, select **Verify email**, then sign in. You do not need an email provider for local testing. Keep these files private because they contain temporary account links.
7. A new player profile starts as a private draft. Select **Save draft** to keep your work private, or complete the essentials and select **Publish profile** when ready. **Save as private draft** removes a published profile from the public directory. Other users can only see published profiles.
8. To try the invitation process, register a scout account with a different email address. Use another browser or a private window to keep the two accounts signed in separately.

The backend does not include built-in passwords or shortcuts for switching between accounts. You can still browse the 48 original fictional profiles and add them to a watchlist, but sending a trial invitation requires a registered player's published profile. The static hosted preview has its own simulated role chooser.

You do not need to run `npm install` to use the application because it uses Node's built-in modules. `npm start` launches the same application as the Windows shortcut, while `npm test` checks it using temporary data. Depending on the Node.js version, you may see a warning that SQLite support is experimental.

## Architecture

| Process | Default port | Responsibility | Owned database |
| --- | --- | --- | --- |
| API gateway | 4100 | Static files, registration, verification, sessions, request routing | auth.sqlite |
| Player | 4101 | Player records and profile ownership | players.sqlite; player-schema.sqlite |
| Scouting | 4102 | Scout-specific watchlists and notes | watchlists.sqlite |
| Invitation | 4103 | Trials, responses and pending notification events | invitations.sqlite |
| Notification | 4104 | Recipient notifications and event deduplication | notifications.sqlite |

Users are authenticated through the gateway, which passes their server-derived identity to the services. The internal services require a shared secret and listen on loopback by default. For local use, this secret is generated when the application starts. In production, it must be configured explicitly. Each domain service uses its own database and does not read another service's database.

Account information is stored in SQL tables with uniqueness and foreign-key constraints. The four domain services store their state as JSON documents inside SQLite, with each write committed atomically. This provides database persistence, although the domain data is not organised as a fully normalised relational model. Each service needs one running instance and its own durable local volume; this release does not support horizontal replicas. The HTTP addresses can be configured through PLAYER_URL, SCOUTING_URL, INVITATION_URL and NOTIFICATION_URL.

When an invitation changes, the change and its pending notification event are saved in the same SQLite write. If the notification service is unavailable, delivery is retried. The receiving service checks for duplicate events so that a notification is not added twice. The retry worker checks once per second. These notifications appear inside the application; trial invitation emails and SMS are not implemented.

## Authentication

- Users register separately and have a fixed player or scout role.
- Email verification is required before signing in. Choosing the scout role does not mean someone's scouting credentials have been verified.
- Passwords use salted scrypt hashes with N=131072, r=8, p=1.
- Session tokens are random, and only their hashes are stored in SQLite.
- Cookies use HttpOnly and SameSite=Strict, with Secure enabled in production.
- Sessions expire after eight hours. Signing out revokes the session, and resetting a password revokes all existing sessions.
- Verification and password reset tokens can only be used once. They expire after 24 hours and 30 minutes respectively.
- Request and account rate limits are stored persistently. The application also limits simultaneous password hashing and checks the exact origin of API writes.
- Profile ownership checks and private scout records restrict who can access or change information.

Authentication is implemented within the application itself. It has not received independent security certification. MFA, identity-provider federation, abuse moderation and an administrative account-management interface are not included.

## Data and backups

The application creates records under `data/`. On its first run, it imports an existing version 1 JSON file into the relevant service's SQLite store and keeps the original file. Once the database exists, it takes precedence. New accounts are not given the original demo account IDs. Previous demo notes and invitations remain in the imported data, but newly registered users cannot access them. Their ownership should not be transferred silently.

To create SQLite snapshots under `backups/`, run `npm run backup`. Stop all services first so the snapshots represent a coordinated backup across the services. To recover data, stop the application, preserve the current data folder and restore the complete set of snapshot databases into a clean data folder before restarting. Never replace a database while its service is running. Backups need to be protected and tested; the included script does not schedule or encrypt them.

## API overview

The public account routes are POST /api/register, /login, /verify-email, /resend-verification, /forgot-password and /reset-password. GET /api/me returns the session identity, while POST /api/logout revokes the session.

The business routes are GET /api/players and /api/players/:id; PATCH /api/players/:id; GET /api/watchlist; PUT/DELETE /api/watchlist/:playerId; GET/POST /api/invitations; PATCH /api/invitations/:id; and GET/PATCH /api/notifications.

Writes must use JSON and an Origin header that matches APP_ORIGIN. The frontend includes these automatically. Directory endpoints do not return account emails or passwords.

## Deployment status

The existing ChatGPT-hosted site remains a demonstration that stores data in the browser. This download contains the updated backend, but the hosted site does not run its Node.js processes or use its SQLite databases. The full backend has been tested locally. External deployment, live email delivery and an independent security review still need to be completed.

Configuration is explained in `docs/DEPLOYMENT.md`, while `docs/LINKEDIN_GUIDE.md` covers demonstrating and sharing the project. The hosted preview should not be described as the deployed microservices backend.

## Checking the update

Run `npm test` to check the server and workspace behaviour automatically. These checks use temporary data and do not use your existing accounts.

The simulated browser test uses jsdom to run the interface handlers against the real backend:

```sh
npm install --no-save --package-lock=false jsdom
npm run test:dom
```

This checks how the interface behaves, but it does not check its appearance. For the optional desktop and mobile browser checks, install Playwright locally:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

The browser check uses temporary accounts and databases on ports 25100–25104. An external email provider is not needed for these checks. Playwright is only required for browser testing; the application itself still runs without npm dependencies.

You can also run `npm run dev -- --port 4173` to start the full application at `http://localhost:4173`, using the normal local data directory. If you have explicitly configured `APP_ORIGIN`, that setting takes precedence and you should open that address instead.

Further details are included in [the change and verification notes](CHANGELOG.md).

## Test coverage

The integration test starts all five processes in an isolated directory. It checks legacy data import, verification requirements, rejection of reused tokens, role and ownership controls, unpublished profiles, cross-origin rejection, password recovery and session revocation. It also checks persistence after a restart, service authentication, retries after an outage, duplicate-event handling and rate limiting. These checks do not replace penetration testing, browser compatibility testing or testing with a live email provider.

## Media and sample records

The directory begins with 48 fictional adult players and 12 fictional clubs. The club names are creative examples and have not been presented as trademark-cleared names. Sample videos are training references rather than footage of those players. Videos on registered players' profiles are supplied by the users and are not independently verified. The application accepts YouTube links, but does not support direct image or video uploads.

## References

- Node.js SQLite API: https://nodejs.org/api/sqlite.html
- OWASP password storage guidance: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- Resend email API: https://resend.com/docs/api-reference/emails/send-email
