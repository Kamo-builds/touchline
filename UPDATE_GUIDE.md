# Update to the free hosted version

This ZIP contains the complete v2.2 project. Upload the contents of its inner `Touchline` folder to the existing repository, keeping the directories intact. Use `docs/FREE_HOSTING.md` for the online setup. The earlier guide below describes v2.1 local improvements.

Keep your previous ZIP and local data as a backup. Google/Supabase mode starts with new online accounts; it does not migrate existing SQLite accounts automatically. Do not upload `.env`, runtime databases or backups to GitHub.

# Trying the updated Touchline project

1. Extract the new ZIP into a new folder and keep the original project folder.
2. Open the extracted **Touchline** folder.
3. Make sure Node.js 24 or later is installed.
4. Double-click **START_WINDOWS.bat** and leave the terminal open.
5. Open **http://localhost:4100** in your browser.

## Using a player account

Create a player account and open the verification link from the newest file in **data/mail**. Once verified, sign in and open **My player profile**.

- Enter your town and save a draft to keep the profile private.
- Complete the details shown in the checklist, then publish your profile when ready.
- If you want to remove it from the directory, choose **Save as private draft**.

During local testing, verification and password reset messages are saved as files. Once production hosting and email delivery are configured, your email provider sends these messages instead.

## Using a scout account

Create and verify a scout account in another browser or a private window so that you can use both accounts separately.

- Filter the player directory, visit the watchlist and return. Your filters will remain selected.
- Save a player and add a private scouting note.
- Find the registered player's published profile and send an invitation for a future trial. Sample profiles cannot receive real invitations.
- Return to the player account to accept or decline the invitation.
- Use the invitation counts, filters, search and sorting to check the outcome.

## Keeping existing local accounts

Extracting the project into a new folder gives it separate data. To keep your existing accounts, first stop the old application and back up its complete **data** folder. Copy that folder into the new **Touchline** folder before starting the update. Keep both the backup and the original folder. Neither application should be running while you copy database files. Profiles that are already published stay published unless their owners make them private.

If you use a customised `.env` file, copy it separately and check its paths and origin. Your data folder and completed `.env` file should not be uploaded to GitHub.

## Before hosting

Check the application in desktop and phone browsers. The automated backend and simulated-interface tests passed, but the visual browser check could not run in the update environment. **CHANGELOG.md** explains what was verified and what still needs checking. Hosting configuration is covered in **docs/DEPLOYMENT.md**.
