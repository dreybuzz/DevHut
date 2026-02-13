/**
 * Vite plugin: Auto-start PasteBin server during development.
 * 
 * When running `npm run dev`, this plugin boots an Express + WebSocket
 * server on the configured port so the React frontend can talk to it
 * without needing Electron or a separate terminal.
 */

import type { Plugin } from 'vite'
import express from 'express'
import { WebSocketServer, WebSocket } from 'ws'
import * as http from 'http'
import * as os from 'os'
import * as fs from 'fs'
import * as path from 'path'

interface Paste {
  id: string
  content: string
  username: string
  createdAt: number
}

const DATA_DIR = path.resolve(process.cwd(), '.devhut-data')
const DATA_FILE = path.join(DATA_DIR, 'pastebin-pastes.json')
const CONFIG_FILE = path.join(DATA_DIR, 'pastebin-config.json')
const DEFAULT_PORT = 5437

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/** Get LAN IPv4 addresses, filtering out VPN/virtual interfaces */
function getNetworkAddresses(): string[] {
  const addrs: string[] = []
  const ifaces = os.networkInterfaces()
  for (const [name, nets] of Object.entries(ifaces)) {
    if (!nets) continue
    // Skip known virtual/VPN interface names
    const lname = name.toLowerCase()
    if (/^(utun|tun|tap|tailscale|wg|docker|br-|veth|vmnet|virbr)/.test(lname)) continue
    for (const net of nets) {
      if (net.internal || net.family !== 'IPv4') continue
      // Skip Tailscale CGNAT range (100.64.0.0/10) and link-local
      const first = parseInt(net.address.split('.')[0], 10)
      const second = parseInt(net.address.split('.')[1], 10)
      if (first === 100 && second >= 64 && second <= 127) continue  // Tailscale
      if (first === 169 && second === 254) continue                  // link-local
      addrs.push(net.address)
    }
  }
  return addrs
}

function loadConfig(): { port: number } {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'))
      if (raw.port && raw.port >= 1024 && raw.port <= 65535) return { port: raw.port }
    }
  } catch { /* ignore */ }
  return { port: DEFAULT_PORT }
}

function saveConfig(port: number) {
  ensureDir(DATA_DIR)
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ port }, null, 2))
}

export default function pastebinDevServer(): Plugin {
  let server: http.Server | null = null
  let wss: WebSocketServer | null = null
  let pastes: Paste[] = []
  let currentPort = DEFAULT_PORT

  function loadPastes() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        pastes = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
      }
    } catch { pastes = [] }
  }

  function savePastes() {
    ensureDir(DATA_DIR)
    fs.writeFileSync(DATA_FILE, JSON.stringify(pastes, null, 2))
  }

  function broadcast(type: string, data: any) {
    if (!wss) return
    const msg = JSON.stringify({ type, data })
    wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(msg) })
  }

  function startServer(port: number): Promise<void> {
    return new Promise((resolve, reject) => {
      currentPort = port
      loadPastes()

      const app = express()
      server = http.createServer(app)
      wss = new WebSocketServer({ server })

      app.use(express.json())

      // CORS
      app.use((_req, res, next) => {
        res.header('Access-Control-Allow-Origin', '*')
        res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, PUT, OPTIONS')
        res.header('Access-Control-Allow-Headers', 'Content-Type')
        if (_req.method === 'OPTIONS') return res.sendStatus(200)
        next()
      })

      // Network info — always includes localhost first
      app.get('/api/network-info', (_req, res) => {
        const lanAddresses = getNetworkAddresses()
        const urls = [
          `http://localhost:${currentPort}`,
          ...lanAddresses.map((a) => `http://${a}:${currentPort}`),
        ]
        res.json({ port: currentPort, addresses: ['localhost', ...lanAddresses], urls })
      })

      // ── Serve built PasteBin web client ──
      const webDistDir = path.resolve(process.cwd(), 'dist-pastebin-web')
      const webIndexPath = path.join(webDistDir, 'index.html')

      // Auto-build web client if it doesn't exist
      if (!fs.existsSync(webIndexPath)) {
        console.log('  📦 Building PasteBin web client...')
        try {
          const { execSync } = require('child_process')
          execSync('npx vite build --config vite.config.pastebin.ts', {
            cwd: process.cwd(),
            stdio: 'pipe',
          })
          console.log('  ✅ PasteBin web client built\n')
        } catch (err) {
          console.error('  ⚠️  Failed to build PasteBin web client:', (err as any).message)
        }
      }

      // Serve static assets (JS, CSS)
      if (fs.existsSync(webDistDir)) {
        app.use(express.static(webDistDir))
      }

      // Fallback: serve index.html for SPA
      app.get('/', (_req, res) => {
        if (fs.existsSync(webIndexPath)) {
          res.sendFile(webIndexPath)
        } else {
          res.send('<html><body style="background:#09090b;color:#e4e4e7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h1>📋 PasteBin</h1><p style="color:#a1a1a6;margin-top:8px">Run <code style="background:#27272a;padding:2px 8px;border-radius:4px">npm run build:web</code> to build the web client</p></div></body></html>')
        }
      })

      // Port config
      app.get('/api/config', (_req, res) => {
        res.json({ port: currentPort })
      })

      app.put('/api/config/port', (req, res) => {
        const { port: newPort } = req.body
        if (!newPort || newPort < 1024 || newPort > 65535) {
          return res.status(400).json({ error: 'Port must be between 1024 and 65535' })
        }
        saveConfig(newPort)
        res.json({ success: true, port: newPort, message: 'Port saved. Restart to apply.' })
      })

      // Paste CRUD
      app.get('/api/pastes', (_req, res) => {
        res.json({ pastes })
      })

      app.post('/api/pastes', (req, res) => {
        const { content, username } = req.body
        if (!content || !username) return res.status(400).json({ error: 'Missing content or username' })
        const paste: Paste = { id: generateId(), content, username, createdAt: Date.now() }
        pastes.push(paste)
        savePastes()
        broadcast('paste:created', paste)
        res.status(201).json(paste)
      })

      app.delete('/api/pastes/:id', (req, res) => {
        const { id } = req.params
        const { username } = req.body
        const idx = pastes.findIndex((p) => p.id === id)
        if (idx === -1) return res.status(404).json({ error: 'Not found' })
        if (pastes[idx].username !== username) return res.status(403).json({ error: 'Unauthorized' })
        pastes.splice(idx, 1)
        savePastes()
        broadcast('paste:deleted', { id })
        res.json({ success: true })
      })

      // WebSocket
      wss.on('connection', (ws) => {
        ws.send(JSON.stringify({ type: 'init', data: pastes }))
      })

      server.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          console.error(`\n  ⚠️  PasteBin: Port ${port} already in use. Server not started.\n`)
          resolve() // Don't fail Vite, just skip the server
        } else {
          reject(err)
        }
      })

      server.listen(port, '0.0.0.0', () => {
        const addrs = getNetworkAddresses()
        console.log('')
        console.log('  📋 PasteBin server running')
        console.log(`     Local:   http://localhost:${port}`)
        addrs.forEach((a) => console.log(`     Network: http://${a}:${port}`))
        console.log('')
        resolve()
      })
    })
  }

  return {
    name: 'devhut-pastebin-server',
    apply: 'serve', // Only during dev

    async configureServer() {
      const config = loadConfig()
      try {
        await startServer(config.port)
      } catch (err) {
        console.error('  ⚠️  PasteBin server failed to start:', err)
      }
    },

    async closeBundle() {
      if (wss) { wss.clients.forEach((c) => c.close()); wss.close(); wss = null }
      if (server) { server.close(); server = null }
    },
  }
}
