# Sharing Touchline on LinkedIn

## 1. Prepare the application

Extract the updated ZIP and install Node.js 24 or later. Run START_WINDOWS.bat, keep the terminal open and visit http://localhost:4100. Create and verify a player account, complete the profile and publish it. Then create and verify a separate scout account. For local verification, copy the link from the latest text file in data/mail into your browser and confirm it. Use a normal browser window for the scout and a private window for the player.

The original 48 players are fictional examples that you can browse. To show how invitations and responses work, use the player account you registered. Keep passwords, verification links, private email addresses and database files out of the recording.

## 2. Record 45-60 seconds

Open Windows Snipping Tool and select video recording. Choose New, select the browser area and start recording. When finished, stop and save it as an MP4. If your version of Snipping Tool does not have a recording option, update it through Microsoft Store or use another screen recorder already installed on your computer.

You can follow this sequence:

| Time | Action |
| --- | --- |
| 0-10 seconds | Show the homepage and club kits. |
| 10-20 seconds | Combine province and position filters. |
| 20-30 seconds | Find your registered player, open the profile and save a scouting note. |
| 30-45 seconds | Send a trial invitation with a future date and a clear venue. |
| 45-60 seconds | Switch to the player window, open Trial invitations and accept. |

Refresh the invitation page if needed. A second technical video could show that the watchlist remains after restarting the application. Practise the sequence before recording. A screen recording with a clear caption is enough; you do not have to add narration.

## 3. Publish your post

1. Sign in to LinkedIn on your computer and open the home feed.
2. Choose Start a post or the video/media control in the share box.
3. Select your MP4 and wait for it to upload and finish processing.
4. Check the preview. Trim unnecessary pauses if the editing option is available, and add captions if you have used narration.
5. Paste the caption below and adjust it so that it accurately describes your contribution and what you can explain confidently.
6. Choose your audience, review the post and select Post when ready.
7. Open the published post to check that the video plays. You can also feature it on your profile if that option is available.

Do not use localhost:4100 as a public demonstration link because it only works on your computer. The current hosted Site is private and uses browser storage, so it does not provide public access to the updated backend. Add a public backend link only after external deployment and access testing. If you upload the source to GitHub, include the actual repository link and leave out .env, data, backups and account mail files.

## Caption

I've been working on Touchline, a grassroots football scouting application that brings together my interest in football and software development.

Players can create their profiles and respond to trial invitations. Scouts can search the directory, keep a watchlist and add private notes about players.

The application uses four Node.js services behind an API gateway. I recently extended it with SQLite storage, individual accounts, email verification and password recovery. The local version now retains records and sessions after a restart.

I also tested how the application handles the notification service going offline. Pending events are kept until the service returns, and checks prevent the same notification from being added twice.

This video shows the application running locally. The directory contains fictional sample players and clubs, with external deployment still being the next stage.

I'd appreciate feedback on how the application works and which features would be useful for grassroots scouting.

#SoftwareDevelopment #NodeJS #Microservices #Football

## Before using the caption

Adjust any first-person statements that do not accurately reflect your contribution. You should be able to explain the gateway, the boundaries between services, SQLite persistence and how notification retries work. The system should only be described as production-ready or externally deployed once those steps have been completed and tested.

## Sources for the posting controls

LinkedIn Help, Share videos on LinkedIn: https://www.linkedin.com/help/linkedin/answer/a7494039
LinkedIn Help, Get started with posting on LinkedIn: https://www.linkedin.com/help/linkedin/answer/a518996
