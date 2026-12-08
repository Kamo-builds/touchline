# Version 2.2 — free hosted mode

- Added Google sign-in through Supabase using a browser-bound PKCE callback and an HttpOnly application session cookie. Sessions expire after eight hours; signing out removes the server session.
- Added online storage for profiles, watchlists, invitations, notifications and accounts. Private data is available through the server only.
- Kept local SQLite and email/password mode for existing local use.
- Added revision checks and serialised state operations to avoid silently overwriting competing changes.
- Kept registered profiles during the original sample-data upgrade.
- Added a Free Render configuration, Supabase SQL and a step-by-step deployment guide.
- Added hosted-data exports and cloud-mode integration tests using an emulated Supabase API.

The live Google consent flow, Supabase SQL execution and hosted restart check remain to be verified with configured accounts. This is a small portfolio prototype, not a production-scale service. No live deployment has been made as part of this update.

# Touchline 2.1.0

## Improvements

- Player-directory filters remain selected in the current browser tab, including after a reload.
- Players can save incomplete profiles privately, publish completed profiles or make a published profile private again.
- The backend restricts access to private drafts. Other users cannot retrieve them by ID, and existing invitations remain available when a profile becomes private.
- A checklist shows which profile details are complete, alongside the saved or unsaved state. Warnings appear before profile edits or scouting notes are discarded.
- Invitations now have status counts, search by player/scout/venue, upcoming and past filters, and sorting by trial date or newest invitation.
- Trials whose dates have passed are labelled. Both the backend and browser demo reject new responses to these trials.
- Navigation reflects the player or scout role, with accessibility labels for the current page and a skip link.
- Small-screen cards, navigation, touch targets and form layouts have been adjusted.
- Passwords can be shown or hidden. Offline messages, request timeouts and protection against repeated watchlist or response clicks have also been added.
- The notifications screen refreshes when its content changes without interrupting profile editing.
- Fictional sample profiles are clearly labelled in the detail view.
- The development launcher now uses a matching default origin when a custom port is selected, along with the configured data directory.

## Verification

The update was checked using Node.js 24.22.3 in a Linux test environment:

- All seven automated tests passed with `npm test`. These include the extended authentication, access-control, draft privacy, publishing/unpublishing, persistence, invitation expiry, recovery, notification retry and launcher checks.
- The jsdom workflow check passed against the real backend. It covered sign-in, password visibility, filter retention, saving players and notes, private drafts, publication validation, unsaved-change protection, trial invitations and acceptance, search/status filters, unpublishing and offline messages.
- JavaScript syntax and ZIP integrity checks passed.

The visual browser check could not be completed. The environment had no working Chromium executable, its download was denied, and the cloud browser could not reach the local development server. A Playwright check is included for follow-up testing, but it has not completed here. Responsive styling, native dialogs and the actual browser layout still need to be reviewed visually.

## Deployment status

This update has not been deployed, and the existing hosted demonstration is unchanged. For production, the full application still needs Node.js hosting with durable storage, an HTTPS origin and configured email delivery for verification and password resets. Each service must still run as a single instance.

These checks assess functionality. They do not represent an independent security audit or testing with a live email provider.
