// The only bridge between the dashboard page and the app.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddy', {
  getState: () => ipcRenderer.invoke('dash:get-state'),
  saveSettings: (partial) => ipcRenderer.invoke('dash:save-settings', partial),
  chooseImage: () => ipcRenderer.invoke('dash:choose-image'),
  saveEvent: (event) => ipcRenderer.invoke('dash:save-event', event),
  deleteEvent: (id) => ipcRenderer.invoke('dash:delete-event', id),
  preview: (type, eventId) => ipcRenderer.invoke('dash:preview', type, eventId),
  logWater: (delta) => ipcRenderer.invoke('dash:log-water', delta),
  pause: (minutes) => ipcRenderer.invoke('dash:pause', minutes),
  resume: () => ipcRenderer.invoke('dash:resume'),
  onUpdate: (callback) => {
    const handler = (_e, state) => callback(state);
    ipcRenderer.on('dash:update', handler);
    return () => ipcRenderer.removeListener('dash:update', handler);
  },
});
