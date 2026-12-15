// Desk Buddy: app entry point. Wires the modules together:
//
//   ActiveWindowWatcher -> ScreenTimeTracker -> Scheduler -> PopupManager
//                                     \-> Store <-/   \-> DashboardWindow, BuddyTray

const path = require('path');
const fs = require('fs');
const { app, powerMonitor, nativeImage, desktopCapturer, screen } = require('electron');

const { Store } = require('./store');
const { ActiveWindowWatcher } = require('./activeWindow');
const { ScreenTimeTracker } = require('./screenTime');
const { Scheduler } = require('./scheduler');
const { PopupManager } = require('./popupWindow');
const { DashboardWindow } = require('./dashboardWindow');
const { BuddyTray } = require('./tray');
const { registerDashboardIpc } = require('./ipc');
const { upcoming } = require('./events');
const { iconPNG } = require('./icon');
const { dateKey } = require('./util');

const SMOKE = process.argv.includes('--smoke');
const START_HIDDEN = process.argv.includes('--hidden');

if (SMOKE) {
  // The smoke test uses a throwaway data folder so it never touches real stats.
  const dir = path.join(app.getPath('temp'), 'desk-buddy-smoke');
  fs.rmSync(dir, { recursive: true, force: true });
  app.setPath('userData', dir);
  // Keep painting windows that other windows cover, so screenshots work.
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
}

app.setAppUserModelId('com.deskbuddy.app');

// `--quit` (used by the "Stop Desk Buddy" shortcut) asks the running copy to
// quit cleanly, saving today's stats first, then exits itself.
const QUIT = process.argv.includes('--quit');

if (!SMOKE && !app.requestSingleInstanceLock({ quit: QUIT })) {
  app.quit(); // another copy is running: it got our message
} else if (QUIT) {
  app.quit(); // nothing was running, so nothing to stop
} else {
  app.whenReady().then(start);
}

function pngImage(sizes, character) {
  const img = nativeImage.createEmpty();
  for (const [size, scaleFactor] of sizes) {
    img.addRepresentation({ scaleFactor, dataURL: `data:image/png;base64,${iconPNG(size, character).toString('base64')}` });
  }
  return img;
}
const appIcon = (character) => pngImage([[256, 1]], character);
const trayIcon = (character) => pngImage([[16, 1], [24, 1.5], [32, 2]], character);

function start() {
  const store = new Store(app.getPath('userData'));
  const watcher = new ActiveWindowWatcher();
  const tracker = new ScreenTimeTracker(store, watcher, powerMonitor);
  const scheduler = new Scheduler(store, tracker);
  const popup = new PopupManager();
  const dashboard = new DashboardWindow(appIcon(store.settings.character));

  const snapshot = () => ({
    now: Date.now(),
    settings: store.settings,
    today: { date: dateKey(), ...store.day() },
    week: store.recentDays(7),
    sessionSeconds: tracker.sessionSeconds,
    currentApp: watcher.appName(),
    appTracking: watcher.supported,
    nextUp: scheduler.nextUp(),
    events: store.events,
    upcoming: upcoming(store.events, 400),
    dataFile: store.file,
  });

  const pushUpdate = () => dashboard.send('dash:update', snapshot());

  const tray = new BuddyTray(trayIcon(store.settings.character), {
    open: () => dashboard.open(),
    preview: (type) => scheduler.preview(type),
    logWater: () => scheduler.logWater(1),
    pause: (m) => (m === 'tomorrow' ? scheduler.pauseUntilTomorrow() : scheduler.pause(m)),
    resume: () => scheduler.resume(),
    quit: () => app.quit(),
    status: () => ({
      name: store.settings.buddyName,
      screenSeconds: store.day().activeSeconds,
      water: store.day().water,
      waterGoal: store.settings.water.dailyGoal,
      pausedUntil: scheduler.pausedUntil,
    }),
  });

  let shownCharacter = store.settings.character;

  const applyLoginItem = () => {
    if (SMOKE) return;
    const args = app.isPackaged ? ['--hidden'] : [app.getAppPath(), '--hidden'];
    app.setLoginItemSettings({ openAtLogin: store.settings.launchAtLogin, path: process.execPath, args });
  };

  registerDashboardIpc({
    store,
    scheduler,
    snapshot,
    onSettingsChanged: () => {
      applyLoginItem();
      if (store.settings.character !== shownCharacter) {
        shownCharacter = store.settings.character;
        tray.setIcon(trayIcon(shownCharacter));
        dashboard.setIcon(appIcon(shownCharacter));
      }
      tray.refresh();
      pushUpdate();
    },
    onDataChanged: pushUpdate,
  });

  scheduler.on('reminder', (r) => popup.show(r));
  scheduler.on('changed', () => {
    tray.refresh();
    pushUpdate();
  });
  popup.on('response', (r, action) => scheduler.handleResponse(r, action));

  let ticks = 0;
  tracker.on('tick', () => {
    pushUpdate();
    if (++ticks % 12 === 0) tray.refresh();
  });

  popup.init();
  watcher.start();
  tracker.start(5000);
  scheduler.start();
  applyLoginItem();

  // Started again: open the dashboard, or quit if it was the Stop shortcut.
  app.on('second-instance', (_e, argv, _cwd, data) => {
    if ((data && data.quit) || argv.includes('--quit')) app.quit();
    else dashboard.open();
  });
  app.on('window-all-closed', () => {
    /* keep running in the tray */
  });
  app.on('before-quit', () => {
    app.isQuitting = true;
    tracker.stop();
    watcher.stop();
    store.flush();
  });

  if (SMOKE) {
    runSmokeTest({ store, watcher, tracker, scheduler, popup, dashboard });
    return;
  }

  if (!START_HIDDEN) dashboard.open();
  scheduler.greet();
}

// ---- smoke test: `npm run smoke -- --smoke-out=<folder>` ------------------------
// Opens every screen, shows every popup, saves screenshots, then quits.

async function runSmokeTest({ store, watcher, tracker, scheduler, popup, dashboard }) {
  const outArg = process.argv.find((a) => a.startsWith('--smoke-out='));
  const outDir = outArg ? outArg.split('=').slice(1).join('=') : path.join(app.getAppPath(), 'smoke-output');
  fs.mkdirSync(outDir, { recursive: true });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const save = async (name, capture) => {
    try {
      const img = await capture();
      fs.writeFileSync(path.join(outDir, name), img.toPNG());
      console.log('[smoke] saved', name, img.getSize());
    } catch (err) {
      console.log('[smoke] could not capture', name, String(err));
    }
  };

  // What's really on screen inside the popup's bounds (includes transparency over the desktop).
  const screenShot = async () => {
    const b = popup.win.getBounds();
    const display = screen.getDisplayMatching(b);
    const sf = display.scaleFactor;
    const [src] = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: Math.round(display.size.width * sf), height: Math.round(display.size.height * sf) },
    });
    return src.thumbnail.crop({
      x: Math.round((b.x - display.bounds.x) * sf),
      y: Math.round((b.y - display.bounds.y) * sf),
      width: Math.round(b.width * sf),
      height: Math.round(b.height * sf),
    });
  };

  seedDemoData(store);
  try {
    dashboard.open();
    await wait(3500);
    await save('dashboard-today.png', () => dashboard.capture());
    for (const tab of ['reminders', 'events', 'settings']) {
      await dashboard.win.webContents.executeJavaScript(`document.querySelector('[data-tab="${tab}"]').click()`);
      await wait(900);
      await save(`dashboard-${tab}.png`, () => dashboard.capture());
    }

    for (const c of ['walker', 'mochi']) fs.writeFileSync(path.join(outDir, `icon-${c}.png`), iconPNG(64, c));

    // The whole choreography once: walk in, talk, answer, walk back out.
    const readyStart = Date.now();
    while (!popup.ready && Date.now() - readyStart < 60000) await wait(250);
    console.log('[smoke] popup ready:', popup.ready, 'after', Date.now() - readyStart, 'ms more; page loading:', popup.win.webContents.isLoading());
    scheduler.preview('water');
    const t0 = Date.now();
    for (const t of [500, 1000, 1500, 2000]) {
      await wait(t0 + t - Date.now());
      await save(`walk-in-${t}.png`, screenShot);
    }
    await wait(2400);
    await save('popup-water.png', screenShot);
    console.log('[smoke] popup state:', JSON.stringify({
      ready: popup.ready, showing: popup.isShowing, queued: popup.queue.length, visible: popup.win.isVisible(),
      page: await popup.win.webContents.executeJavaScript(
        "({ actions: document.getElementById('actions').children.length, character: document.getElementById('scene').dataset.character, type: document.getElementById('scene').dataset.type })"),
    }));
    await popup.win.webContents.executeJavaScript("document.querySelector('#actions .btn, #actions button')?.click()");
    await wait(700);
    await save('answer-reply.png', screenShot);
    await wait(1400);
    await save('walk-out-1.png', screenShot);
    await wait(700);
    await save('walk-out-2.png', screenShot);
    await wait(1500);
    console.log('[smoke] popup still showing after walk-out:', popup.isShowing);
    for (const type of ['break', 'lunch', 'event', 'eventSoon', 'screenLimit', 'hello']) {
      scheduler.preview(type);
      await wait(4400);
      await save(`popup-${type}.png`, () => popup.capture());
      popup.forceHide();
      await wait(700);
    }
    store.updateSettings({ character: 'mochi' });
    scheduler.preview('hello');
    await wait(4400);
    await save('popup-mochi-hello.png', () => popup.capture());
    popup.forceHide();

    console.log('[smoke] foreground app reading:', JSON.stringify(watcher.current), 'supported:', watcher.supported);
    console.log('[smoke] tracker session seconds:', Math.round(tracker.sessionSeconds));
    console.log('[smoke] OK');
  } catch (err) {
    console.error('[smoke] FAILED', err);
    process.exitCode = 1;
  }
  app.quit();
  setTimeout(() => app.exit(process.exitCode || 0), 3000); // don't let a stuck capture keep it alive
}

/** Fill the throwaway smoke-test store with a plausible day so charts have something to draw. */
function seedDemoData(store) {
  store.state.pausedUntil = Date.now() + 3600 * 1000;
  const day = store.day();
  const hours = [0, 0, 0, 0, 0, 0, 0, 0, 1500, 3100, 3400, 2900, 1800, 600, 2700, 3300, 3000, 2400, 900, 0, 0, 0, 0, 0];
  day.hours = hours;
  day.activeSeconds = hours.reduce((a, b) => a + b, 0);
  day.apps = {
    'Visual Studio Code': 9800,
    'Google Chrome': 7600,
    'Microsoft Teams': 3400,
    Spotify: 1500,
    'Desktop & File Explorer': 1100,
    Notion: 900,
    Slack: 700,
    Figma: 350,
    Other: 250,
  };
  day.water = 5;
  day.breaksTaken = 3;
  day.longestStretch = 4700;
  const week = [21500, 26800, 18200, 30100, 25400, 9800];
  week.forEach((secs, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const rec = store.day(dateKey(d));
    rec.activeSeconds = secs;
    rec.water = 4 + (i % 4);
  });
  const soon = new Date();
  soon.setDate(soon.getDate() + 3);
  store.events.push(
    { id: 'demo1', title: "Mom's birthday", date: dateKey(soon), time: '09:00', kind: 'birthday', repeat: 'yearly', dayBefore: true, note: '' },
    { id: 'demo2', title: 'Team retro', date: dateKey(), time: '16:00', kind: 'meeting', repeat: 'weekly', dayBefore: false, note: '' }
  );
}
