# Free hosting option

For Render Free, Supabase Free and Google sign-in, follow [FREE_HOSTING.md](FREE_HOSTING.md). The persistent-disk and email-provider instructions below apply to the original SQLite deployment, not the free hosted mode.

# Deploying the full backend

## What is ready

The project includes four services, an API gateway, SQLite storage, account registration, email verification and password recovery. The native Node.js workflow has been tested. A Docker Compose configuration is also included to help prepare for deployment. Docker could not be run in the build workspace, so this configuration still needs to be tested on your computer or server.

## Local configuration

Use Node.js 24 or later. If you need to change the defaults, copy `.env.example` to `.env`. Otherwise, keep the default origin `http://localhost:4100` and open that exact address. Without an email provider key, account emails are saved in `data/mail`. Development mode should not be exposed to the public internet.

## External deployment

The backend needs a server or container host that can run long-running Node.js processes and provide persistent disks. The existing static Site cannot run these processes. A host therefore needs to be chosen and configured before the backend can be considered live. No hosting account has been created or charged for this project.

1. Prepare a server with Node.js 24 or Docker and Compose. Use a persistent local disk rather than an ephemeral filesystem or a network-shared SQLite database. The server needs enough memory for at least two concurrent 128 MiB scrypt operations, as well as all the services. Measure resource use under realistic load.
2. Configure a domain and an HTTPS reverse proxy. The proxy should forward requests only to the gateway. Ports 4101-4104 must remain inaccessible to the public internet.
3. Create a Resend account, verify a sending domain and obtain an API key. Add the following values securely to the server configuration. Do not include them in Git or a LinkedIn screenshot:

   ```text
   NODE_ENV=production
   APP_ORIGIN=https://your-actual-domain
   RESEND_API_KEY=your-real-key
   EMAIL_FROM=Touchline <accounts@your-verified-domain>
   SERVICE_KEY=your-random-secret
   ```

   Generate a secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and keep the output private. All services use the same secret in this release. The placeholder text above must not be used as the actual secret.
4. On a single server, `npm start` runs the services on loopback. Configure a process supervisor to restart the application after a failure or reboot, and keep `DATA_DIR` persistent across releases. For containers, set SERVICE_KEY in a local `.env` file and run `docker compose up --build -d`. The supplied configuration maps the gateway to server loopback and gives each service a separate container volume. Do not run `docker compose down -v`, as this removes the volumes.
5. For production Compose, add `-f compose.yaml -f compose.production.yaml`. This override requires APP_ORIGIN, RESEND_API_KEY and EMAIL_FROM. The reverse proxy must use the exact public origin you configured. Production startup fails if the required values are missing.
6. Test registration with an email address you control. Check that the email arrives, complete verification and sign in. Publish a test player profile, then send an invitation from a separate scout account. Test password reset delivery as well, and confirm that existing sessions stop working after the reset.
7. Restart the services and check that the records remain. Temporarily stop the notification service, create an invitation, then restart it. Confirm that the notification arrives once.
8. Set up monitoring, scheduled backups and a recovery process that has been tested. Before collecting real player information, review the requirements for retention, consent, moderation and deletion. This version is intended for adults and does not provide a youth safeguarding workflow.

## Limits to resolve before a broader launch

Each service must run as a single instance. Domain state is held in memory and saved as a SQLite JSON document, so horizontal scaling would require a normalised database model and a concurrency design. On a single host, the supervisor stops all processes if one exits; Compose can restart services individually. Authentication rate limits use the socket address, which may be shared when requests pass through a proxy. Before serving substantial public traffic, add a trusted-proxy configuration and edge controls. Forwarded headers should not be trusted blindly.

The application does not include MFA, social login, image/video file uploads, invitation emails, an account deletion interface, a moderation console or a security audit. HTTPS, cookies, real email delivery, backup restoration and expected load still need to be tested on the selected host before the system is described as production-ready.
