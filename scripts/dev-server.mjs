/**
 * Standalone PasteBin server for development without Electron.
 * Usage:
 *   node scripts/dev-server.mjs
 *   node scripts/dev-server.mjs --port 8080
 *
 * This starts the same Express + WebSocket server that Electron runs,
 * so the React frontend can talk to it at http://localhost:<port>.
 */

import express from 'express'
import { WebSocketServer } from 'ws'
import * as http from 'http'
import * as os from 'os'
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ── Config ──
const args = process.argv.slice(2)
const portArgIdx = args.indexOf('--port')
const DEFAULT_PORT = 5437
const DATA_DIR = path.join(__dirname, '..', '.devhut-data')
const DATA_FILE = path.join(DATA_DIR, 'pastebin-pastes.json')
const CONFIG_FILE = path.join(DATA_DIR, 'pastebin-config.json')

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'))
    }
  } catch { /* ignore */ }
  return {}
}

function saveConfig(config) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
}

const config = loadConfig()
let PORT = portArgIdx !== -1 ? parseInt(args[portArgIdx + 1], 10) : (config.port || DEFAULT_PORT)
if (isNaN(PORT) || PORT < 1024 || PORT > 65535) PORT = DEFAULT_PORT

// Save chosen port
saveConfig({ ...config, port: PORT })

// ── Data ──
let pastes = []

function loadPastes() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      pastes = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
      console.log(`Loaded ${pastes.length} pastes`)
    }
  } catch { pastes = [] }
}

function savePastes() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(DATA_FILE, JSON.stringify(pastes, null, 2))
}

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function getNetworkAddresses() {
  const addrs = []
  const interfaces = os.networkInterfaces()
  for (const [name, nets] of Object.entries(interfaces)) {
    if (!nets) continue
    const lname = name.toLowerCase()
    if (/^(utun|tun|tap|tailscale|wg|docker|br-|veth|vmnet|virbr)/.test(lname)) continue
    for (const net of nets) {
      if (net.internal || net.family !== 'IPv4') continue
      const first = parseInt(net.address.split('.')[0], 10)
      const second = parseInt(net.address.split('.')[1], 10)
      if (first === 100 && second >= 64 && second <= 127) continue
      if (first === 169 && second === 254) continue
      addrs.push(net.address)
    }
  }
  return addrs
}

// ── Server ──
loadPastes()

const app = express()
const server = http.createServer(app)
const wss = new WebSocketServer({ server })

app.use(express.json())

// CORS
app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type')
  if (_req.method === 'OPTIONS') return res.sendStatus(200)
  next()
})

app.get('/api/network-info', (_req, res) => {
  const lanAddresses = getNetworkAddresses()
  const urls = [`http://localhost:${PORT}`, ...lanAddresses.map((a) => `http://${a}:${PORT}`)]
  res.json({ port: PORT, addresses: ['localhost', ...lanAddresses], urls })
})

const webDistDir = path.join(__dirname, '..', 'dist-pastebin-web')
const webIndexPath = path.join(webDistDir, 'index.html')

if (fs.existsSync(webDistDir)) {
  app.use(express.static(webDistDir))
}

app.get('/', (_req, res) => {
  if (fs.existsSync(webIndexPath)) {
    res.sendFile(webIndexPath)
  } else {
    res.send('<html><body style="background:#09090b;color:#e4e4e7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh"><div style="text-align:center"><h1>📋 PasteBin</h1><p style="color:#a1a1a6;margin-top:8px">Run <code style="background:#27272a;padding:2px 8px;border-radius:4px">npm run build:web</code> first</p></div></body></html>')
  }
})

app.get('/api/config', (_req, res) => {
  res.json({ port: PORT })
})

app.put('/api/config/port', (req, res) => {
  const { port: newPort } = req.body
  if (!newPort || newPort < 1024 || newPort > 65535) {
    return res.status(400).json({ error: 'Port must be between 1024 and 65535' })
  }
  saveConfig({ ...config, port: newPort })
  res.json({ success: true, port: newPort, message: 'Port saved. Restart the dev server to apply.' })
})

app.get('/api/pastes', (_req, res) => res.json({ pastes }))

app.post('/api/pastes', (req, res) => {
  const { content, username } = req.body
  if (!content || !username) return res.status(400).json({ error: 'Missing content or username' })

  const paste = { id: generateId(), content, username, createdAt: Date.now() }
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

wss.on('connection', (ws) => {
  console.log('WebSocket client connected')
  ws.send(JSON.stringify({ type: 'init', data: pastes }))
  ws.on('close', () => console.log('WebSocket client disconnected'))
})

function broadcast(type, data) {
  const msg = JSON.stringify({ type, data })
  wss.clients.forEach((c) => { if (c.readyState === 1) c.send(msg) })
}

server.listen(PORT, '0.0.0.0', () => {
  console.log('')
  console.log('  ╔══════════════════════════════════════╗')
  console.log('  ║   🗂️  DevHut PasteBin Server         ║')
  console.log('  ╚══════════════════════════════════════╝')
  console.log('')
  console.log(`  Local:   http://localhost:${PORT}`)
  const addrs = getNetworkAddresses()
  addrs.forEach((a) => console.log(`  Network: http://${a}:${PORT}`))
  console.log('')
  console.log('  Pastes stored in:', DATA_DIR)
  console.log('')
})
