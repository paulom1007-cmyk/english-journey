const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('journeyAPI', {
  loadState: () => ipcRenderer.invoke('journey:loadState'),
  saveState: (state) => ipcRenderer.invoke('journey:saveState', state),
  fsrsRate: (cardData, grade) => ipcRenderer.invoke('journey:fsrsRate', { cardData, grade }),
  exportProgress: (state) => ipcRenderer.invoke('journey:exportProgress', state),
  importProgress: () => ipcRenderer.invoke('journey:importProgress'),
  loadContent: (filename) => ipcRenderer.invoke('journey:loadContent', filename),
  loadLocale: (code) => ipcRenderer.invoke('journey:loadLocale', code),
  appInfo: () => ipcRenderer.invoke('journey:appInfo')
});
