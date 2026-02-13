import { ipcMain } from 'electron'
import * as os from 'os'
import * as http from 'http'
import { PasteBinServer } from '../servers/pastebin-server'

/** Quick HTTP GET, returns parsed JSON or null */
function httpGet(url: string, timeout = 2000): Promise<any> {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout }, (res) => {
      let data = ''
      res.on('data', (chunk) => (data += chunk))
      res.on('end', () => {
        try { resolve(JSON.parse(data)) } catch { resolve(null) }
      })
    })
    req.on('error', () => resolve(null))
    req.on('timeout', () => { req.destroy(); resolve(null) })
  })
}

export function setupPastebinIPC(server: PasteBinServer) {
  ipcMain.handle('pastebin:system-username', async () => {
    return os.userInfo().username || null
  })

  ipcMain.handle('pastebin:server-info', async () => {
    const port = server.getPort()
    const running = server.isRunning()

    // If server is running (either ours or external), get network info
    if (running) {
      // Try to query the actual server for addresses (works for both own and external)
      const info = await httpGet(`http://localhost:${port}/api/network-info`)
      if (info) {
        return { running: true, port: info.port || port, addresses: info.addresses || [], urls: info.urls || [] }
      }
      // Fallback: compute locally
      const localInfo = server.getNetworkInfo()
      return { running: true, ...localInfo }
    }

    return { running: false, port, addresses: [], urls: [] }
  })

  ipcMain.handle('pastebin:get-port', async () => server.getPort())

  ipcMain.handle('pastebin:set-port', async (_event, { port }: { port: number }) => {
    if (port < 1024 || port > 65535) {
      return { success: false, error: 'Port must be between 1024 and 65535' }
    }
    try {
      await server.restart(port)
      return { success: true, port: server.getPort() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('pastebin:restart', async () => {
    try {
      await server.restart()
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
