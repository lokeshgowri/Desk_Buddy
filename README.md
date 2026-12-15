# Desk Buddy

A little desktop buddy for Windows that walks onto your screen to remind you to
**drink water**, **take breaks**, **go for lunch**, and to **celebrate special days**,
while keeping track of your **screen time**.

The buddy walks in from the bottom-left corner, shows the reminder in a speech
bubble, waits for your answer and walks back out. You can use a realistic
cut-out of your own photo, a drawn hoodie buddy, or Mochi the forest spirit.

## Features

- **Water, breaks and lunch:** nudges on your schedule, only inside your active hours.
- **Screen time:** active time per day, per hour and per app. Idle time is not
  counted, and stepping away long enough counts as a break.
- **Special days:** birthdays, anniversaries, meetings and holidays, with a
  heads-up the day before. They can repeat weekly, monthly or yearly.
- **Your own character:** pick a photo and the app can remove its background for you.
- **Dashboard:** today's stats, a 7-day chart, upcoming events and all settings.
- **Tray icon:** log water, say hi, pause reminders, or quit.
- **Start with Windows:** starts quietly in the tray when you sign in.

Everything stays on your computer. Nothing is sent anywhere.

## Requirements

| What | Version | Needed for |
|---|---|---|
| Windows | 10 or 11 | The app (screen-time tracking uses Windows APIs) |
| [Node.js](https://nodejs.org/) (includes npm) | 18 or newer (tested on 24) | Installing and running the app |
| [Git](https://git-scm.com/) | any | Downloading the project |
| [Python](https://www.python.org/) | 3.9 or newer (tested on 3.12) | *Optional:* removing the background from your photo |

Electron (the desktop framework) and the font are installed by `npm install`;
you don't need to install them separately.

## Install and run

```powershell
git clone https://github.com/lokeshgowri/Desk_Buddy.git
cd Desk_Buddy
npm install
npm start
```

The dashboard opens and your buddy walks in to say hello. Closing the window
keeps Desk Buddy running in the tray (the icon near the clock). To stop it,
choose **Quit** from the tray icon's menu.

## Desktop shortcuts to start and stop

```powershell
npm run shortcuts
```

This puts two shortcuts on your desktop:

- **Desk Buddy** starts the app. If it's already running, it opens the dashboard
  instead of starting a second copy.
- **Stop Desk Buddy** quits the app, saving today's stats first.

Run it again if you move the project folder, so the shortcuts point to the new place.

## Start automatically with Windows

In the dashboard, open **Settings** and turn on **Start with Windows**.
From then on Desk Buddy starts by itself, hidden in the tray, every time you sign in.

You can also switch it on without opening the app (with Desk Buddy closed):

```powershell
node tools/enable-autostart.js
npm start
```

If you move the project folder, run `npm install` in the new place and start
the app once. It updates the startup entry to the new location by itself.

## Use your own photo as the buddy

In **Settings**, click **Choose my picture…** and pick a full-length photo of
yourself (JPG or PNG). A walking GIF or WebP works too; animated pictures are
used as they are.

To have the app cut you out of the background, set up the optional
background remover once:

```powershell
python -m venv "$env:USERPROFILE\.desk-buddy\venv"
& "$env:USERPROFILE\.desk-buddy\venv\Scripts\python.exe" -m pip install "rembg[cpu]"
```

After that, choosing a JPG or PNG asks **Remove background?** The first time
it downloads a person-detection model (about 176 MB) into
`%USERPROFILE%\.rembg`; after that it works offline.

You can also make a cut-out from the command line. The result is saved next
to the photo as `<name>-cutout.png`:

```powershell
npm run cutout -- "C:\path\to\photo.jpg"
```

The venv lives in your user folder rather than in the project because
onnxruntime (used by rembg) can't load its DLLs from very long folder paths.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Run Desk Buddy |
| `npm run smoke -- --smoke-out=<folder>` | Self-test: opens every screen and popup, saves screenshots to the folder, then quits. Uses a throwaway data folder, so your real stats are untouched. |
| `npm run cutout -- <photo> [out.png]` | Cut a person out of a photo (needs the optional background remover) |
| `npm run shortcuts` | Put **Desk Buddy** and **Stop Desk Buddy** shortcuts on the desktop |
| `node tools/enable-autostart.js` | Turn on Start with Windows without opening the app |

## Where your data is kept

Settings, screen-time stats and events are saved in
`%APPDATA%\Desk Buddy\desk-buddy-data.json`. Stats older than 60 days are
cleaned up automatically. The path is also shown at the bottom of **Settings**.

## Project structure

```
src/
  main/        Electron main process
    main.js          app start-up, tray, windows, self-test
    scheduler.js     decides when each reminder is due
    screenTime.js    active and idle time, breaks
    activeWindow.js  which app is in front (via PowerShell)
    popupWindow.js   the transparent popup in the bottom-left corner
    store.js         saving settings and stats
    cutout.js        calls the background remover
  preload/     the bridge between the pages and the app
  renderer/
    popup/       the walking character and speech bubble
    dashboard/   stats, reminders, special days, settings
    shared/      characters, theme, chime sound
tools/
  cutout.py            background removal with rembg
  enable-autostart.js  turn on Start with Windows
  make-shortcuts.js    desktop shortcuts to start and stop
```

## Troubleshooting

- **`npm start` says Electron failed to install:** run
  `node node_modules/electron/install.js`, then `npm start` again.
- **No reminders appear:** check that reminders aren't paused (sidebar) and
  that the current time is inside your active hours (**Settings**).
  Special days pop up at any time.
- **Background removal says "No person found":** use a clear, full-length
  photo of a real person; drawings aren't recognised.
- **Per-app screen time is missing for the first few seconds:** foreground-app
  detection takes about 15 seconds to warm up after start.
