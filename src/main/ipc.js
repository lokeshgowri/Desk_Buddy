// Messages from the dashboard page to the main process.

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { ipcMain, dialog, BrowserWindow } = require('electron');
const { normalizeEvent } = require('./events');
const cutout = require('./cutout');

/**
 * @param {object} ctx { store, scheduler, snapshot(), onSettingsChanged(), onDataChanged() }
 */
function registerDashboardIpc(ctx) {
  const { store, scheduler } = ctx;

  ipcMain.handle('dash:get-state', () => ctx.snapshot());

  ipcMain.handle('dash:save-settings', (_e, partial) => {
    store.updateSettings(partial || {});
    ctx.onSettingsChanged();
    return ctx.snapshot();
  });

  // Pick a picture (PNG cut-out or walking GIF) to use as the character.
  ipcMain.handle('dash:choose-image', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const res = await dialog.showOpenDialog(win, {
      title: 'Choose your character picture',
      properties: ['openFile'],
      filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'apng'] }],
    });
    if (res.canceled || !res.filePaths[0]) return ctx.snapshot();
    const src = res.filePaths[0];
    const ext = path.extname(src).toLowerCase();
    const dataDir = path.dirname(store.file);

    // Offer to cut the person out of a still photo (animated pictures are used as they are).
    let dest = path.join(dataDir, `custom-character${ext}`);
    let made = false;
    if (cutout.available() && ['.png', '.jpg', '.jpeg'].includes(ext)) {
      const { response } = await dialog.showMessageBox(win, {
        type: 'question',
        buttons: ['Remove background', 'Use as it is'],
        defaultId: 0,
        cancelId: 1,
        message: 'Remove the background from this photo?',
        detail: 'Only you will walk onto the screen. This takes a few seconds and happens on this computer.',
      });
      if (response === 0) {
        const out = path.join(dataDir, 'custom-character.png');
        try {
          await cutout.run(src, out);
          dest = out;
          made = true;
        } catch (err) {
          await dialog.showMessageBox(win, {
            type: 'warning',
            message: 'Could not remove the background, so the photo is used as it is.',
            detail: String(err.message || err).slice(0, 400),
          });
        }
      }
    }
    // Keep a copy next to the app's data so it still works if the original moves.
    if (!made) fs.copyFileSync(src, dest);
    const url = `${pathToFileURL(dest).href}?v=${Date.now()}`; // new URL so the new picture shows
    store.updateSettings({ character: 'custom', customImage: url });
    ctx.onSettingsChanged();
    return ctx.snapshot();
  });

  ipcMain.handle('dash:save-event', (_e, input) => {
    try {
      const ev = normalizeEvent(input || {}, store.settings.events.defaultTime);
      const i = store.events.findIndex((e) => e.id === ev.id);
      if (i >= 0) store.events[i] = ev;
      else store.events.push(ev);
      store.save();
      ctx.onDataChanged();
      return { ok: true, state: ctx.snapshot() };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('dash:delete-event', (_e, id) => {
    const i = store.events.findIndex((e) => e.id === id);
    if (i >= 0) store.events.splice(i, 1);
    store.save();
    ctx.onDataChanged();
    return ctx.snapshot();
  });

  ipcMain.handle('dash:preview', (_e, type, eventId) => {
    const allowed = ['water', 'break', 'lunch', 'screenLimit', 'hello', 'event', 'eventSoon'];
    if (allowed.includes(type)) scheduler.preview(type, eventId);
    return true;
  });

  ipcMain.handle('dash:log-water', (_e, delta) => {
    scheduler.logWater(delta > 0 ? 1 : -1);
    return ctx.snapshot();
  });

  ipcMain.handle('dash:pause', (_e, minutes) => {
    if (minutes === 'tomorrow') scheduler.pauseUntilTomorrow();
    else scheduler.pause(Math.max(1, Math.min(24 * 60, Number(minutes) || 60)));
    return ctx.snapshot();
  });

  ipcMain.handle('dash:resume', () => {
    scheduler.resume();
    return ctx.snapshot();
  });
}

module.exports = { registerDashboardIpc };
