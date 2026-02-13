import { ipcMain, app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

const getUserDataPath = () => app.getPath('userData')
const getDevHutDir = () => path.join(getUserDataPath(), 'devhut')
const getModulesDataDir = () => path.join(getDevHutDir(), 'modules')
const getSharedDataPath = () => path.join(getDevHutDir(), 'shared.json')
const getStatusesPath = () => path.join(getDevHutDir(), 'module-statuses.json')

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function loadJSON(filePath: string): any {
  try {
    if (!fs.existsSync(filePath)) return null
    const content = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(content)
  } catch (err) {
    console.error(`[Storage] Failed to load JSON from ${filePath}:`, err)
    return null
  }
}

function saveJSON(filePath: string, data: any): void {
  const dir = path.dirname(filePath)
  ensureDir(dir)
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
}

// Module data
ipcMain.handle(
  'storage:saveModuleData',
  async (_event, { moduleId, fileName, key, data }) => {
    const dir = getModulesDataDir()
    ensureDir(dir)

    const filePath = path.join(dir, fileName)
    const existing = loadJSON(filePath) || {}
    existing[key] = data
    saveJSON(filePath, existing)
  }
)

ipcMain.handle('storage:loadModuleData', async (_event, { moduleId }) => {
  const filePath = path.join(getModulesDataDir(), `${moduleId}.json`)
  return loadJSON(filePath) || {}
})

// Shared data
ipcMain.handle('storage:saveSharedData', async (_event, { data }) => {
  saveJSON(getSharedDataPath(), data)
})

ipcMain.handle('storage:loadSharedData', async () => {
  return loadJSON(getSharedDataPath()) || {}
})

// Module statuses
ipcMain.handle('storage:saveModuleStatuses', async (_event, { statuses }) => {
  saveJSON(getStatusesPath(), statuses)
})

ipcMain.handle('storage:loadModuleStatuses', async () => {
  return loadJSON(getStatusesPath()) || {}
})
