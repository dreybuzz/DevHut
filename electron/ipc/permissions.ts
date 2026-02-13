import { ipcMain } from 'electron'

// Permission checking IPC (for future use)
ipcMain.handle(
  'permissions:check',
  async (_event, { moduleId, permission }) => {
    // For MVP, all declared permissions are granted
    return true
  }
)

ipcMain.handle(
  'permissions:request',
  async (_event, { moduleId, permissions }) => {
    // For MVP, auto-grant all permissions
    return { granted: true, permissions }
  }
)
