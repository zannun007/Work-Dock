/**
 * The only bridge between the window and the system.
 * The app needs one fact here: it runs in the desktop shell, not in a browser.
 */

const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('workdock', {
  desktop: true,
  platform: process.platform,
  electron: process.versions.electron,
})
