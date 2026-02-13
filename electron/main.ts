import { app, BrowserWindow } from 'electron'
import * as path from 'path'
import { setupAutoUpdater } from './updater'
import { PasteBinServer } from './servers/pastebin-server'
import { setupPastebinIPC } from './ipc/pastebin'
import './ipc/handlers'
import './ipc/permissions'

// ── Prevent server errors from crashing Electron ──
process.on('uncaughtException', (err) => {
  console.error('[Main] Uncaught exception (non-fatal):', err.message)
  // Don't exit — keep the app running
})
process.on('unhandledRejection', (reason) => {
  console.error('[Main] Unhandled rejection (non-fatal):', reason)
})

let mainWindow: BrowserWindow | null = null
let pastebinServer: PasteBinServer | null = null
const isDev = !app.isPackaged

function getDataDir(): string {
  return path.join(app.getPath('userData'), 'devhut')
}

async function createWindow() {
  const isMac = process.platform === 'darwin'

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'DevHut',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    ...(isMac
      ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 16, y: 16 } }
      : { titleBarStyle: 'default' as const }),
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  if (!isDev) {
    setupAutoUpdater(mainWindow)
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.on('ready', async () => {
  const dataDir = getDataDir()
  pastebinServer = new PasteBinServer({ port: 5437, dataDir })

  // Register IPC before starting so renderer can query even if start fails
  setupPastebinIPC(pastebinServer)

  try {
    await pastebinServer.start()
  } catch (err) {
    // Server failed but app continues — renderer falls back to localStorage
    console.error('[Main] PasteBin server failed to start:', err)
  }

  await createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (mainWindow === null) createWindow()
})

app.on('before-quit', async () => {
  if (pastebinServer) await pastebinServer.stop()
})
