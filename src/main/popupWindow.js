// The character popup: a transparent, always-on-top window in the bottom-left
// corner; the character walks in from the screen edge. It never steals keyboard focus, and clicks pass through its empty
// (transparent) areas to whatever is underneath.
//
// Reminders are queued and shown one at a time.

const path = require('path');
const EventEmitter = require('events');
const { BrowserWindow, screen, ipcMain } = require('electron');

const WIDTH = 520;
const HEIGHT = 440;

class PopupManager extends EventEmitter {
  constructor() {
    super();
    this.queue = [];
    this.current = null;
    this.ready = false;
    this.win = null;
  }

  init() {
    this.win = new BrowserWindow({
      width: WIDTH,
      height: HEIGHT,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      title: 'Desk Buddy',
      webPreferences: {
        preload: path.join(__dirname, '..', 'preload', 'popupPreload.js'),
        contextIsolation: true,
        sandbox: true,
        backgroundThrottling: false,
      },
    });
    this.win.setAlwaysOnTop(true, 'screen-saver');
    this.win.setIgnoreMouseEvents(true, { forward: true });
    this.win.loadFile(path.join(__dirname, '..', 'renderer', 'popup', 'popup.html'));
    // The page says when it's ready. Page-load events aren't reliable here: a
    // hidden window can leave the photo's image request pending, so the page
    // never "finishes loading". A fallback timer covers a missed message.
    let warmedUp = false;
    const warmUp = () => {
      if (warmedUp || this.win.isDestroyed()) return;
      warmedUp = true;
      clearTimeout(fallback);
      // Show the (still empty, click-through) window once so its first real
      // appearance animates smoothly instead of waiting on a first paint.
      this._position();
      this.win.showInactive();
      setTimeout(() => {
        if (!this.current) this.win.hide();
        this.ready = true;
        this._next();
      }, 800);
    };
    const fallback = setTimeout(warmUp, 5000);
    ipcMain.once('popup:ready', warmUp);

    ipcMain.on('popup:respond', (_e, action) => this._respond(String(action)));
    ipcMain.on('popup:hidden', () => this._hidden());
    ipcMain.on('popup:click-through', (_e, through) => {
      if (this.win && !this.win.isDestroyed()) this.win.setIgnoreMouseEvents(Boolean(through), { forward: true });
    });
  }

  show(reminder) {
    // Don't stack identical routine nudges (e.g. two water reminders in the queue).
    if (!reminder.preview && this.queue.some((r) => r.type === reminder.type && r.type !== 'event')) return;
    this.queue.push(reminder);
    this._next();
  }

  get isShowing() {
    return Boolean(this.current);
  }

  _next() {
    if (!this.ready || this.current || !this.queue.length) return;
    this.current = this.queue.shift();
    this._position();
    this.win.webContents.send('popup:show', this.current);
    this.win.showInactive();
    this.win.setAlwaysOnTop(true, 'screen-saver');

    // Safety net in case the page never reports back.
    clearTimeout(this.safety);
    const secs = this.current.seconds > 0 ? this.current.seconds : 3600;
    this.safety = setTimeout(() => {
      this._respond('timeout');
      this._hidden();
    }, (secs + 15) * 1000);
  }

  _respond(action) {
    const r = this.current;
    if (!r || r.answered) return;
    r.answered = true;
    this.emit('response', r, action);
  }

  _hidden() {
    clearTimeout(this.safety);
    if (!this.current) return;
    if (!this.current.answered) this._respond('dismiss');
    this.current = null;
    if (this.win && !this.win.isDestroyed()) {
      this.win.setIgnoreMouseEvents(true, { forward: true });
      this.win.hide();
    }
    setTimeout(() => this._next(), 500);
  }

  /** Hide immediately without animation (used by the smoke test). */
  forceHide() {
    if (this.current) this.current.answered = true;
    this._hidden();
  }

  _position() {
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    const wa = display.workArea;
    this.win.setBounds({
      x: Math.round(wa.x),
      y: Math.round(wa.y + wa.height - HEIGHT),
      width: WIDTH,
      height: HEIGHT,
    });
  }

  capture() {
    return this.win.webContents.capturePage(undefined, { stayAwake: true });
  }
}

module.exports = { PopupManager };
