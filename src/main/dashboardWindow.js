// The dashboard: screen-time stats, reminder settings and special events.
// Closing it only hides it; the buddy keeps running in the system tray.

const path = require('path');
const { BrowserWindow, app } = require('electron');

class DashboardWindow {
  constructor(icon) {
    this.icon = icon;
    this.win = null;
    this.ready = false;
  }

  _create() {
    this.win = new BrowserWindow({
      width: 1140,
      height: 800,
      minWidth: 920,
      minHeight: 640,
      show: false,
      title: 'Desk Buddy',
      icon: this.icon,
      backgroundColor: '#f6f0e2',
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, '..', 'preload', 'dashboardPreload.js'),
        contextIsolation: true,
        sandbox: true,
      },
    });
    this.win.removeMenu();
    this.win.loadFile(path.join(__dirname, '..', 'renderer', 'dashboard', 'dashboard.html'));
    this.win.webContents.once('did-finish-load', () => {
      this.ready = true;
    });
    this.win.on('close', (e) => {
      if (!app.isQuitting) {
        e.preventDefault();
        this.win.hide();
      }
    });
  }

  open() {
    if (!this.win || this.win.isDestroyed()) this._create();
    if (this.win.isMinimized()) this.win.restore();
    this.win.show();
    this.win.focus();
  }

  setIcon(icon) {
    this.icon = icon;
    if (this.win && !this.win.isDestroyed()) this.win.setIcon(icon);
  }

  get visible() {
    return Boolean(this.win && !this.win.isDestroyed() && this.win.isVisible());
  }

  send(channel, payload) {
    if (this.ready && this.visible) this.win.webContents.send(channel, payload);
  }

  capture() {
    return this.win.webContents.capturePage(undefined, { stayAwake: true });
  }
}

module.exports = { DashboardWindow };
