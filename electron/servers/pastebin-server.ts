import express from 'express'
import { WebSocketServer, WebSocket } from 'ws'
import * as http from 'http'
import * as net from 'net'
import * as os from 'os'
import * as fs from 'fs'
import * as path from 'path'

export interface Paste {
  id: string
  content: string
  username: string
  createdAt: number
}

export interface PasteBinServerConfig {
  port: number
  dataDir: string
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/** Get LAN IPv4 addresses, filtering out VPN/virtual interfaces */
function getNetworkAddresses(): string[] {
  const addresses: string[] = []
  const ifaces = os.networkInterfaces()
  for (const [name, nets] of Object.entries(ifaces)) {
    if (!nets) continue
    const lname = name.toLowerCase()
    if (/^(utun|tun|tap|tailscale|wg|docker|br-|veth|vmnet|virbr)/.test(lname)) continue
    for (const net of nets) {
      if (net.internal || net.family !== 'IPv4') continue
      const first = parseInt(net.address.split('.')[0], 10)
      const second = parseInt(net.address.split('.')[1], 10)
      if (first === 100 && second >= 64 && second <= 127) continue
      if (first === 169 && second === 254) continue
      addresses.push(net.address)
    }
  }
  return addresses
}

/** Probe whether a port is already bound. Resolves true if in use. */
function portInUse(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const tester = net.createServer()
      .once('error', (err: NodeJS.ErrnoException) => {
        resolve(err.code === 'EADDRINUSE')
      })
      .once('listening', () => {
        tester.close(() => resolve(false))
      })
      .listen(port, '0.0.0.0')
  })
}

export class PasteBinServer {
  private pastes: Paste[] = []
  private server: http.Server | null = null
  private wss: WebSocketServer | null = null
  private port: number
  private dataDir: string
  private dataFile: string
  private configFile: string
  /** True if another process already owns the port (e.g. Vite plugin in dev) */
  private externalServer = false

  constructor(config: PasteBinServerConfig) {
    this.port = config.port
    this.dataDir = config.dataDir
    this.dataFile = path.join(this.dataDir, 'pastebin-pastes.json')
    this.configFile = path.join(this.dataDir, 'pastebin-config.json')
    this.ensureDataDir()
  }

  private ensureDataDir() {
    if (!fs.existsSync(this.dataDir)) fs.mkdirSync(this.dataDir, { recursive: true })
  }

  private loadPastes() {
    try {
      if (fs.existsSync(this.dataFile)) {
        this.pastes = JSON.parse(fs.readFileSync(this.dataFile, 'utf-8'))
        console.log(`[PasteBin] Loaded ${this.pastes.length} pastes from disk`)
      }
    } catch { this.pastes = [] }
  }

  private savePastes() {
    try { fs.writeFileSync(this.dataFile, JSON.stringify(this.pastes, null, 2)) }
    catch (err) { console.error('[PasteBin] Failed to save pastes:', err) }
  }

  saveConfig() {
    try { fs.writeFileSync(this.configFile, JSON.stringify({ port: this.port }, null, 2)) }
    catch { /* ignore */ }
  }

  loadConfig(): { port: number } {
    try {
      if (fs.existsSync(this.configFile)) {
        const raw = JSON.parse(fs.readFileSync(this.configFile, 'utf-8'))
        if (raw.port >= 1024 && raw.port <= 65535) return { port: raw.port }
      }
    } catch { /* ignore */ }
    return { port: this.port }
  }

  getPort(): number { return this.port }

  getNetworkInfo(): { port: number; addresses: string[]; urls: string[] } {
    const lanAddresses = getNetworkAddresses()
    return {
      port: this.port,
      addresses: ['localhost', ...lanAddresses],
      urls: [
        `http://localhost:${this.port}`,
        ...lanAddresses.map((a) => `http://${a}:${this.port}`),
      ],
    }
  }

  isRunning(): boolean {
    // True if we started the server OR if an external server owns the port
    return this.externalServer || (this.server !== null && this.server.listening)
  }

  async start(): Promise<void> {
    // Load saved config
    const savedConfig = this.loadConfig()
    this.port = savedConfig.port

    // ── Check if port is already taken (e.g. Vite dev-server plugin) ──
    const taken = await portInUse(this.port)
    if (taken) {
      console.log(`[PasteBin] Port ${this.port} already in use — connecting to existing server`)
      this.externalServer = true
      return // Nothing to start; the renderer talks to the existing server
    }

    // ── Start our own server ──
    if (this.server?.listening) {
      await this.stop()
    }

    this.loadPastes()

    return new Promise<void>((resolve, reject) => {
      const app = express()
      const httpServer = http.createServer(app)

      // Catch errors BEFORE creating WSS or calling listen
      httpServer.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`[PasteBin] Port ${this.port} became busy — using external server`)
          this.externalServer = true
          resolve() // Don't crash, just degrade gracefully
        } else {
          console.error('[PasteBin] Server error:', err.message)
          reject(err)
        }
      })

      this.server = httpServer
      this.wss = new WebSocketServer({ server: httpServer })

      // Catch WSS errors too
      this.wss.on('error', (err) => {
        console.error('[PasteBin] WebSocket error:', err.message)
      })

      app.use(express.json())

      // CORS
      app.use((_req, res, next) => {
        res.header('Access-Control-Allow-Origin', '*')
        res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, PUT, OPTIONS')
        res.header('Access-Control-Allow-Headers', 'Content-Type')
        if (_req.method === 'OPTIONS') return res.sendStatus(200)
        next()
      })

      app.get('/api/network-info', (_req, res) => res.json(this.getNetworkInfo()))
      app.get('/api/config', (_req, res) => res.json({ port: this.port }))

      // ── Serve built PasteBin web client ──
      const webDistPaths = [
        path.resolve(process.cwd(), 'dist-pastebin-web'),
        path.resolve(__dirname, '..', 'dist-pastebin-web'),
        path.resolve(__dirname, '..', '..', 'dist-pastebin-web'),
      ]
      let webDistDir = ''
      for (const p of webDistPaths) {
        if (fs.existsSync(path.join(p, 'index.html'))) { webDistDir = p; break }
      }

      if (webDistDir) {
        app.use(express.static(webDistDir))
      }

      app.get('/', (_req, res) => {
        const indexPath = webDistDir ? path.join(webDistDir, 'index.html') : ''
        if (indexPath && fs.existsSync(indexPath)) {
          res.sendFile(indexPath)
        } else {
          res.send('<html><body style="background:#09090b;color:#e4e4e7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h1>📋 PasteBin</h1><p style="color:#a1a1a6;margin-top:8px">Web client not built. Run <code style="background:#27272a;padding:2px 8px;border-radius:4px">npm run build:web</code></p></div></body></html>')
        }
      })

      app.put('/api/config/port', (req, res) => {
        const { port: newPort } = req.body
        if (!newPort || newPort < 1024 || newPort > 65535) {
          return res.status(400).json({ error: 'Port must be between 1024 and 65535' })
        }
        this.port = newPort
        this.saveConfig()
        res.json({ success: true, port: newPort, message: 'Port saved. Restart to apply.' })
      })

      app.get('/api/pastes', (_req, res) => res.json({ pastes: this.pastes }))

      app.post('/api/pastes', (req, res) => {
        const { content, username } = req.body
        if (!content || !username) return res.status(400).json({ error: 'Missing content or username' })
        const paste: Paste = { id: generateId(), content, username, createdAt: Date.now() }
        this.pastes.push(paste)
        this.savePastes()
        this.broadcast('paste:created', paste)
        res.status(201).json(paste)
      })

      app.delete('/api/pastes/:id', (req, res) => {
        const { id } = req.params
        const { username } = req.body
        const idx = this.pastes.findIndex((p) => p.id === id)
        if (idx === -1) return res.status(404).json({ error: 'Not found' })
        if (this.pastes[idx].username !== username) return res.status(403).json({ error: 'Unauthorized' })
        this.pastes.splice(idx, 1)
        this.savePastes()
        this.broadcast('paste:deleted', { id })
        res.json({ success: true })
      })

      this.wss.on('connection', (ws) => {
        ws.send(JSON.stringify({ type: 'init', data: this.pastes }))
      })

      httpServer.listen(this.port, '0.0.0.0', () => {
        const info = this.getNetworkInfo()
        console.log(`[PasteBin] Server listening on port ${this.port}`)
        console.log(`[PasteBin] Local:   http://localhost:${this.port}`)
        info.urls.forEach((url) => console.log(`[PasteBin] Network: ${url}`))
        resolve()
      })
    })
  }

  async stop(): Promise<void> {
    if (this.externalServer) {
      this.externalServer = false
      return
    }
    return new Promise((resolve) => {
      if (this.wss) {
        this.wss.clients.forEach((c) => c.close())
        this.wss.close()
        this.wss = null
      }
      if (this.server) {
        this.server.close(() => { this.server = null; resolve() })
      } else {
        resolve()
      }
    })
  }

  async restart(newPort?: number): Promise<void> {
    if (newPort !== undefined) {
      this.port = newPort
      this.saveConfig()
    }
    this.externalServer = false
    await this.stop()
    await this.start()
  }

  private broadcast(type: string, data: any) {
    if (!this.wss) return
    const msg = JSON.stringify({ type, data })
    this.wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(msg) })
  }
}
