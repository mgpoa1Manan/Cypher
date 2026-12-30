const { contextBridge, ipcRenderer } = require('electron');

let token = '', glass = false;
try { token = ipcRenderer.sendSync('cypher:get-token'); glass = !!ipcRenderer.sendSync('cypher:get-glass'); } catch {}

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  token,
  glass,
  // console window controls (kept compatible with the original TitleBar)
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  // the morphing assistant window
  win: {
    getState: () => ipcRenderer.invoke('win:get-state'),
    setMode: (m) => ipcRenderer.send('win:set-mode', m),
    setPref: (k, v) => ipcRenderer.send('win:set-pref', k, v),
    openConsole: () => ipcRenderer.send('win:open-console'),
    openArgos: () => ipcRenderer.send('win:open-argos'),
    quit: () => ipcRenderer.send('win:quit'),
    onMode: (cb) => { const h = (_e, m) => cb(m); ipcRenderer.on('win:mode', h); return () => ipcRenderer.removeListener('win:mode', h); },
    onSummon: (cb) => { const h = (_e, d) => cb(d); ipcRenderer.on('win:summon', h); return () => ipcRenderer.removeListener('win:summon', h); },
  },
  key: {
    status: () => ipcRenderer.invoke('key:status'),
    set: (k) => ipcRenderer.invoke('key:set', k),
  },
});
