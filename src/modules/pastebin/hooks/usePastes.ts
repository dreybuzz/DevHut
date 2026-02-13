import { useState, useEffect, useCallback, useRef } from 'react'
import { Paste } from '../types'
import { generateId, isElectron, getIpcRenderer } from '@/core/utils/helpers'

const STORAGE_KEY = 'devhut:module:pastebin:local-pastes'
const PORT_KEY = 'devhut:pastebin:port'
const DEFAULT_PORT = 5437

async function resolvePort(): Promise<number> {
  // In Electron, ask main process for the actual running port
  if (isElectron()) {
    try {
      const ipc = getIpcRenderer()
      const info = await ipc?.invoke('pastebin:server-info')
      if (info?.port) {
        localStorage.setItem(PORT_KEY, String(info.port))
        return info.port
      }
    } catch { /* fall through */ }
  }
  // Fallback: localStorage or default
  const stored = localStorage.getItem(PORT_KEY)
  return stored ? parseInt(stored, 10) : DEFAULT_PORT
}

export function usePastes() {
  const [pastes, setPastes] = useState<Paste[]>([])
  const [loading, setLoading] = useState(false)
  const [serverMode, setServerMode] = useState<boolean | null>(null)
  const [port, setPortState] = useState(DEFAULT_PORT)
  const [networkUrls, setNetworkUrls] = useState<string[]>([])
  const [localUrl, setLocalUrl] = useState('')
  const wsRef = useRef<WebSocket | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const getApiBase = useCallback(() => {
    // In Electron, always use localhost (talking to own server or Vite plugin)
    if (isElectron()) return `http://localhost:${port}`
    // In browser, use wherever we were loaded from (works from any machine)
    return window.location.origin
  }, [port])

  const loadLocal = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) setPastes(JSON.parse(stored))
    } catch { /* ignore */ }
  }, [])

  const saveLocal = useCallback((newPastes: Paste[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newPastes))
  }, [])

  const fetchPastes = useCallback(async (apiBase: string) => {
    try {
      const res = await fetch(`${apiBase}/api/pastes`, { signal: AbortSignal.timeout(2000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setPastes(data.pastes || [])
      return true
    } catch {
      return false
    }
  }, [])

  const fetchNetworkInfo = useCallback(async (apiBase: string) => {
    try {
      const res = await fetch(`${apiBase}/api/network-info`, { signal: AbortSignal.timeout(2000) })
      if (res.ok) {
        const data = await res.json()
        // External URLs only (not localhost)
        setNetworkUrls(data.urls || [])
        setLocalUrl(`http://localhost:${data.port}`)
      }
    } catch { /* ignore */ }
  }, [])

  const setupWebSocket = useCallback((resolvedPort: number) => {
    try {
      // In Electron: always localhost; in browser: use current host
      const wsHost = isElectron()
        ? `ws://localhost:${resolvedPort}`
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
      const socket = new WebSocket(wsHost)

      socket.onmessage = (event) => {
        try {
          const { type, data } = JSON.parse(event.data)
          switch (type) {
            case 'init': setPastes(data); break
            case 'paste:created': setPastes((prev) => [...prev, data]); break
            case 'paste:deleted': setPastes((prev) => prev.filter((p) => p.id !== data.id)); break
          }
        } catch { /* ignore */ }
      }

      socket.onerror = () => {
        // Fallback to polling if WS fails
        if (!pollRef.current) {
          const apiBase = isElectron()
            ? `http://localhost:${resolvedPort}`
            : window.location.origin
          pollRef.current = setInterval(() => fetchPastes(apiBase), 5000)
        }
      }

      wsRef.current = socket
    } catch {
      const apiBase = isElectron()
        ? `http://localhost:${resolvedPort}`
        : window.location.origin
      pollRef.current = setInterval(() => fetchPastes(apiBase), 5000)
    }
  }, [fetchPastes])

  // Initialize
  useEffect(() => {
    let cancelled = false

    const init = async () => {
      const resolvedPort = await resolvePort()
      if (cancelled) return
      setPortState(resolvedPort)

      const apiBase = isElectron()
        ? `http://localhost:${resolvedPort}`
        : window.location.origin
      const connected = await fetchPastes(apiBase)
      if (cancelled) return

      setServerMode(connected)

      if (connected) {
        setupWebSocket(resolvedPort)
        fetchNetworkInfo(apiBase)
      } else {
        loadLocal()
        setLocalUrl(`http://localhost:${resolvedPort}`)
      }
    }
    init()

    return () => {
      cancelled = true
      if (wsRef.current) { wsRef.current.close(); wsRef.current = null }
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
    }
  }, [])

  // Change port (triggers server restart in Electron)
  const setPort = useCallback(async (newPort: number) => {
    if (newPort < 1024 || newPort > 65535) return { success: false, error: 'Port must be between 1024 and 65535' }

    if (isElectron()) {
      try {
        const ipc = getIpcRenderer()
        const result = await ipc?.invoke('pastebin:set-port', { port: newPort })
        if (result?.success) {
          localStorage.setItem(PORT_KEY, String(newPort))
          setPortState(newPort)
          // Reconnect
          window.location.reload()
          return { success: true }
        }
        return result
      } catch (err: any) {
        return { success: false, error: err.message }
      }
    } else {
      // Browser-only: just save the port, user needs to restart dev-server manually
      localStorage.setItem(PORT_KEY, String(newPort))
      setPortState(newPort)
      return { success: true, message: 'Port saved. Restart the dev server with --port ' + newPort }
    }
  }, [])

  // Create paste
  const createPaste = useCallback(async (content: string, username: string) => {
    setLoading(true)
    try {
      if (serverMode) {
        const res = await fetch(`${getApiBase()}/api/pastes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, username }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
      } else {
        const newPaste: Paste = { id: generateId(), content, username, createdAt: Date.now() }
        setPastes((prev) => { const updated = [...prev, newPaste]; saveLocal(updated); return updated })
      }
    } catch (err) {
      console.error('[PasteBin] Create failed:', err)
    } finally {
      setLoading(false)
    }
  }, [serverMode, getApiBase, saveLocal])

  // Delete paste
  const deletePaste = useCallback(async (id: string, username: string) => {
    try {
      if (serverMode) {
        const res = await fetch(`${getApiBase()}/api/pastes/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
      } else {
        setPastes((prev) => { const updated = prev.filter((p) => p.id !== id); saveLocal(updated); return updated })
      }
    } catch (err) {
      console.error('[PasteBin] Delete failed:', err)
    }
  }, [serverMode, getApiBase, saveLocal])

  return { pastes, createPaste, deletePaste, loading, serverMode, port, setPort, networkUrls, localUrl }
}
