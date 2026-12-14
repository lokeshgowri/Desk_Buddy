// System-tray icon and its right-click menu.

const { Tray, Menu } = require('electron');
const { formatDuration } = require('./util');

class BuddyTray {
  /**
   * @param {Electron.NativeImage} icon
   * @param {object} h handlers: open, preview(type), logWater, pause(min|'tomorrow'), resume, quit, status()
   */
  constructor(icon, h) {
    this.h = h;
    this.tray = new Tray(icon);
    this.tray.on('click', () => h.open());
    this.refresh();
  }

  setIcon(icon) {
    this.tray.setImage(icon);
  }

  refresh() {
    const { h } = this;
    const st = h.status();
    this.tray.setToolTip(
      `${st.name} · ${formatDuration(st.screenSeconds)} screen time · ${st.water}/${st.waterGoal} glasses` +
        (st.pausedUntil ? ' · paused' : '')
    );

    const pausedLabel = st.pausedUntil
      ? `Paused until ${new Date(st.pausedUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : null;

    this.tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: `Open ${st.name}'s dashboard`, click: h.open },
        { type: 'separator' },
        { label: 'I drank a glass of water', click: () => h.logWater() },
        { label: `Say hi to ${st.name}`, click: () => h.preview('hello') },
        { type: 'separator' },
        ...(pausedLabel
          ? [
              { label: pausedLabel, enabled: false },
              { label: 'Resume reminders', click: h.resume },
            ]
          : [
              {
                label: 'Pause reminders',
                submenu: [
                  { label: 'For 30 minutes', click: () => h.pause(30) },
                  { label: 'For 1 hour', click: () => h.pause(60) },
                  { label: 'For 2 hours', click: () => h.pause(120) },
                  { label: 'Until tomorrow', click: () => h.pause('tomorrow') },
                ],
              },
            ]),
        { type: 'separator' },
        { label: 'Quit', click: h.quit },
      ])
    );
  }
}

module.exports = { BuddyTray };
