import { BrowserWindow, dialog } from 'electron'

export function setupAutoUpdater(mainWindow: BrowserWindow) {
  try {
    const { autoUpdater } = require('electron-updater')

    autoUpdater.checkForUpdatesAndNotify()

    autoUpdater.on('update-available', () => {
      mainWindow.webContents.send('update:available')
    })

    autoUpdater.on('update-downloaded', () => {
      dialog
        .showMessageBox(mainWindow, {
          type: 'info',
          title: 'Update Ready',
          message: 'An update is ready to install. Restart now?',
          buttons: ['Restart Now', 'Later'],
        })
        .then(({ response }) => {
          if (response === 0) {
            autoUpdater.quitAndInstall()
          }
        })
    })

    autoUpdater.on('error', (err: Error) => {
      console.error('[Updater] Error:', err.message)
    })
  } catch (err) {
    console.warn('[Updater] electron-updater not available:', err)
  }
}
