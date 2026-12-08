# Touchline

Touchline is a grassroots football application that allows players to publish their profiles and scouts to discover players, keep private scouting notes and arrange trials.

## Live website

**[Open Touchline](https://touchline-ewuo.onrender.com/)**

The hosted application runs on Render and uses Supabase for Google sign-in and persistent data storage. Since it uses a free hosting plan, the website may take longer to respond after a period of inactivity.

## Using the hosted version

Visitors can browse published player profiles without signing in.

To access a workspace, select **Sign in**, choose **Player** or **Scout**, and continue with Google. The workspace you choose when creating your account remains linked to that account. Selecting a different role when signing in again does not change it.

### Players

Players can use the application to:

- Create and edit their own profiles.
- Save incomplete profiles as private drafts.
- Complete the required information and publish their profiles in the directory.
- Change published profiles back to private drafts.
- Add an optional YouTube video link.
- View trial invitations and accept or decline pending invitations before the trial date.

The profile form supports players aged 18–65 and includes all nine South African provinces. It also shows which information is still needed before a profile can be published.

### Scouts

Scouts can use the application to:

- Search, filter and sort the player directory.
- Save players to a personal watchlist.
- Keep private notes about players on their watchlist.
- Send trial invitations to registered players whose profiles are published.
- Track invitations and player responses.

Selecting the scout workspace does not mean that a person's professional scouting credentials have been verified.

### Notifications and interface

Players and scouts receive notifications inside the application when trial invitations are sent or answered. These notifications are not sent through email or SMS. In the hosted version, the notification delivery worker runs every 30 seconds. The browser checks for notifications every five seconds while a signed-in page is visible. Delivery may take longer if a service is unavailable or the hosting service is waking up.

Directory filters remain selected within the same browser tab. The interface also warns users about unsaved profile changes or notes and includes layouts for mobile devices. Users can search invitations and filter them by status, but responses are no longer accepted once the trial date has passed.

## Sample players and media

The initial directory includes 48 fictional adult players and 12 fictional clubs. These records are used to demonstrate the application and are not real scouting listings. Scouts can add sample players to their watchlists, but cannot send them trial invitations.

Videos on the sample profiles are training references rather than footage of those fictional players. Registered players can add their own video links, although these are not independently verified. The application accepts supported HTTPS YouTube links. Direct image and video uploads are not implemented.

## Architecture

Both the hosted and local versions use an API gateway and four separate Node.js domain-service processes. These processes communicate with one another over HTTP.

For the included Render deployment, **all five processes run together in one Docker web service**. They are not deployed as five separate Render services.

| Process | Default local port | Responsibility |
| --- | --- | --- |
| API gateway | 4100 | Serves the frontend, handles authentication and routes API requests |
| Player service | 4101 | Manages player profiles, publication and profile ownership |
| Scouting service | 4102 | Manages private watchlists and scouting notes |
| Invitation service | 4103 | Handles trial invitations, responses and pending notification events |
| Notification service | 4104 | Handles recipient notifications, duplicate-event checks and read status |

Render provides the gateway's public port through `PORT`. The internal services listen on loopback by default and require the shared `SERVICE_KEY`. The gateway passes the authenticated user's identity to these services when making requests.

### Hosted storage

The server communicates with Supabase through its HTTP APIs. The `supabase/setup.sql` file defines the following PostgreSQL tables:

| Table | Contents |
| --- | --- |
| `touchline_state` | Named JSONB state documents and revision numbers for domain data |
| `touchline_accounts` | Application account and workspace information linked to Supabase Auth users |
| `touchline_sessions` | Hashed application session tokens and expiry times |

Instead of storing every player, invitation and note in separate relational tables, the application keeps domain records in JSONB state documents. Revision checks are used when saving changes. If another request has already changed the information, the save is rejected with HTTP 409 rather than silently overwriting the newer revision.

The SQL configuration enables row-level security and removes direct table permissions from anonymous and authenticated browser clients. The server accesses the tables using a privileged Supabase key and carries out workspace and ownership checks before returning or changing information. This key must remain on the server.

When an invitation changes, the invitation and its pending notification event are saved together in the invitation state document. The application retries notification delivery when needed, while the notification service checks event IDs to prevent duplicate notifications.

Touchline is a portfolio prototype intended to run as one Render instance. It has not been designed as a horizontally scaled platform. Accounts and data from the local SQLite version are also not automatically transferred to Supabase.

### Hosted authentication

The hosted version uses Google sign-in through Supabase Auth with a PKCE flow. Once sign-in is completed, Touchline creates its own application session.

- The user's player or scout workspace remains the same across sign-ins.
- Application sessions expire after eight hours.
- Session-token hashes are stored in Supabase, while the raw session tokens are held in cookies.
- Application cookies use `HttpOnly` and `SameSite=Strict`, with `Secure` enabled in production.
- Signing out revokes the current Touchline session.
- API requests that change data must use JSON and come from the configured application origin.

The hosted Google mode does not use the local email/password registration and password-reset process. The local authentication instructions therefore do not apply when signing in to the live website.

## Technology

- JavaScript, HTML and CSS.
- Node.js 24 or later, including its built-in HTTP, cryptography and SQLite APIs.
- Docker and Render for hosting.
- Supabase Auth and PostgreSQL-backed storage for the hosted version.
- SQLite for the local version.
- Node's test runner, with optional jsdom and Playwright checks.

## Run locally on Windows

The following instructions use the default **local SQLite and email/password mode**. If your `.env` file is already configured for hosted mode, use a separate checkout or adjust that configuration before following these steps.

1. Install Node.js 24 or later. Enter `node --version` to check the installed version.
2. Clone the repository or download and extract its ZIP file. Run the application from the folder containing `package.json` and `start.mjs`.
3. Double-click `START_WINDOWS.bat` and keep the terminal open. Alternatively, run `npm start` from that folder.
4. Open **http://localhost:4100**.
5. Select **Sign in**, followed by **Create an account**. Choose Player or Scout, then enter your name, email address and a password of at least 15 characters.
6. Open the newest `.txt` file in `data/mail`. Copy the complete verification URL into your browser, verify the email address and sign in. Keep these temporary account links private.
7. If you are signed in as a player, save a draft or complete and publish your profile.
8. To test trial invitations, create a separate scout account and sign in using another browser or a private window.

The application uses Node's built-in modules, so npm dependencies do not need to be installed for normal local startup. The optional browser-testing tools are installed separately.

In local mode, accounts are stored in SQLite SQL tables, while domain state is stored in SQLite JSON documents. Authentication uses salted scrypt password hashes, email-verification and password-reset tokens, and expiring cookie sessions. Verification emails are written to local files, so an external email provider is not needed during development.

The frontend also includes a browser-storage demo fallback. This is separate from the server-backed Render deployment and should not be used to describe how the hosted version handles authentication or stores data.

## Deploy your own hosted instance

The [hosted setup guide](docs/FREE_HOSTING.md) explains how to configure Render, Supabase and Google sign-in.

The repository includes the following deployment files:

- `Dockerfile`: runs the gateway and four domain services together as a non-root user.
- `render.yaml`: provides an optional Render Blueprint configuration.
- `supabase/setup.sql`: creates the application tables and configures access.
- `.env.example`: lists configuration names and examples. A completed `.env` file should not be committed.

The hosted version uses these environment variables:

| Variable | Purpose |
| --- | --- |
| `NODE_ENV=production` | Enables production behaviour |
| `HOST=0.0.0.0` | Makes the gateway reachable by Render |
| `AUTH_PROVIDER=google` | Selects Google sign-in |
| `STORAGE_BACKEND=supabase` | Selects hosted storage |
| `APP_ORIGIN` | Sets the exact HTTPS origin, without a trailing slash |
| `SUPABASE_URL` | Provides the Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Provides the server-side secret or legacy service-role key |
| `SERVICE_KEY` | Provides the shared service secret, containing at least 32 random characters |

Render supplies `PORT`. Secrets must not be included in GitHub, frontend code, README files or screenshots.

Google OAuth settings and Supabase redirect URLs must match your deployment. If the Google OAuth application is restricted to test users, only the permitted accounts can access it. A successful deployment does not, on its own, confirm that the complete sign-in and account workflows work for every visitor.

## Backups

Run the following command from an environment configured for the storage mode you want to back up:

```sh
npm run backup
```

### Hosted mode

When `STORAGE_BACKEND=supabase` and the required server credentials are configured, the command exports `touchline_state` and `touchline_accounts`. The export is saved as `touchline-cloud.json` inside a timestamped `backups/` directory.

The export **does not include Supabase Auth identities or active sessions**, so it is not a complete Supabase project backup. Pause application writes when taking a coordinated snapshot. The exported file should be protected and kept outside the hosting service's temporary filesystem. An automated cloud restore command is not provided.

### Local mode

In local mode, the command creates SQLite snapshots inside a timestamped `backups/` directory. Stop all services first so that the snapshots form a coordinated backup. To restore them, stop the application, preserve the current data folder and copy the complete set of snapshot databases into a clean data folder before restarting.

The backup script does not schedule or encrypt backups.

## API overview

### Hosted authentication

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/google/start` | Starts Google sign-in with the selected workspace |
| GET | `/api/auth/google/callback` | Completes the OAuth callback |
| GET | `/api/me` | Returns the current user, or `null` when signed out |
| POST | `/api/logout` | Revokes the current application session |

### Business routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/players` | Lists visible profiles |
| GET | `/api/players/:id` | Returns a visible profile |
| PATCH | `/api/players/:id` | Updates the signed-in player's profile |
| GET | `/api/watchlist` | Returns the scout's watchlist |
| PUT / DELETE | `/api/watchlist/:playerId` | Saves notes or removes a watchlist entry |
| GET / POST | `/api/invitations` | Lists permitted invitations or creates one as a scout |
| PATCH | `/api/invitations/:id` | Accepts or declines an invitation as its player recipient |
| GET / PATCH | `/api/notifications` | Returns notifications or marks the current user's notifications as read |

Requests that change data require a matching `Origin` header and JSON content. Workspace and ownership checks also apply. Through the application, a player's private draft is only visible to its owner.

The local email/password mode additionally provides `/api/register`, `/api/login`, `/api/verify-email`, `/api/resend-verification`, `/api/forgot-password` and `/api/reset-password` as POST routes.

`GET /health` checks whether the gateway can communicate with the four internal services. It does not complete a Google sign-in or verify every database workflow.

## Tests

Run the automated test suite using:

```sh
npm test
```

The suite includes tests for local authentication and persistence, workspace helper functions, and hosted-mode behaviour using an **emulated Supabase API**. The hosted-mode tests check callback binding, retained roles, ownership controls, remote-state persistence after process restarts, session expiry, conflicting saves and outages. They do not sign in through the real Google service or connect to the production Supabase database.

To run the optional frontend checks:

```sh
npm install --no-save --package-lock=false jsdom
npm run test:dom
```

For the optional desktop and mobile browser checks:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

These checks do not replace testing the hosted player and scout workflows with separate accounts. The [hosting guide](docs/FREE_HOSTING.md) includes a checklist for testing the live application, while the [changelog](CHANGELOG.md) contains development notes.

## Scope and limitations

- Trial invitations and responses produce in-app notifications only.
- Sample players cannot receive invitations.
- Selecting a player or scout role does not verify a person's professional identity.
- Direct media uploads, an administrative account-management interface and abuse moderation are not implemented.
- Free hosting and database plans have usage limits and may pause after inactivity.
- The application has not undergone an independent security review.

## Documentation

- [Hosted setup guide](docs/FREE_HOSTING.md)
- [Additional deployment notes](docs/DEPLOYMENT.md)
- [Change history](CHANGELOG.md)

The hosted setup guide explains the Google/Supabase version. Earlier deployment notes about SQLite and email providers describe the alternative local-storage configuration.
