"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electron", {
  ipcRenderer: {
    send: (channel, data) => electron.ipcRenderer.send(channel, data),
    invoke: (channel, data) => electron.ipcRenderer.invoke(channel, data),
    on: (channel, callback) => {
      electron.ipcRenderer.on(channel, (_event, ...args) => callback(...args));
    },
    removeAllListeners: (channel) => electron.ipcRenderer.removeAllListeners(channel)
  },
  platform: process.platform,
  versions: {
    node: process.versions.node,
    electron: process.versions.electron,
    chrome: process.versions.chrome
  }
});
