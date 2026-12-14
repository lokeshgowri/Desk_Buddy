// The only bridge between the character popup and the app.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('popupApi', {
  onShow: (callback) => ipcRenderer.on('popup:show', (_e, reminder) => callback(reminder)),
  respond: (action) => ipcRenderer.send('popup:respond', action),
  hidden: () => ipcRenderer.send('popup:hidden'),
  ready: () => ipcRenderer.send('popup:ready'),
  setClickThrough: (through) => ipcRenderer.send('popup:click-through', through),
});
