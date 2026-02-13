import { useState, useEffect } from 'react'
import { ModuleSettingsProps } from '@/core/types/module'
import { isElectron, getIpcRenderer } from '@/core/utils/helpers'

const PORT_KEY = 'devhut:pastebin:port'
const DEFAULT_PORT = 5437

export default function PasteBinSettings({ moduleId, enabled }: ModuleSettingsProps) {
  const [currentPort, setCurrentPort] = useState(DEFAULT_PORT)
  const [portInput, setPortInput] = useState('')
  const [portStatus, setPortStatus] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' })
  const [serverRunning, setServerRunning] = useState<boolean | null>(null)
  const [networkUrls, setNetworkUrls] = useState<string[]>([])

  // Fetch current server info on mount
  useEffect(() => {
    fetchServerInfo()
  }, [])

  const fetchServerInfo = async () => {
    // Try Electron IPC first
    if (isElectron()) {
      try {
        const ipc = getIpcRenderer()
        const info = await ipc?.invoke('pastebin:server-info')
        if (info) {
          setCurrentPort(info.port)
          setPortInput(String(info.port))
          setServerRunning(info.running)
          setNetworkUrls(info.urls || [])
          return
        }
      } catch { /* fall through */ }
    }

    // Try HTTP API
    const port = parseInt(localStorage.getItem(PORT_KEY) || String(DEFAULT_PORT), 10)
    setCurrentPort(port)
    setPortInput(String(port))

    try {
      const res = await fetch(`http://localhost:${port}/api/network-info`, { signal: AbortSignal.timeout(2000) })
      if (res.ok) {
        const data = await res.json()
        setServerRunning(true)
        setCurrentPort(data.port)
        setPortInput(String(data.port))
        setNetworkUrls(data.urls || [])
      } else {
        setServerRunning(false)
      }
    } catch {
      setServerRunning(false)
    }
  }

  const handlePortChange = async () => {
    const newPort = parseInt(portInput, 10)
    if (isNaN(newPort) || newPort < 1024 || newPort > 65535) {
      setPortStatus({ type: 'error', message: 'Port must be between 1024 and 65535' })
      return
    }
    if (newPort === currentPort) {
      setPortStatus({ type: 'idle', message: '' })
      return
    }

    setPortStatus({ type: 'idle', message: '' })

    // Try Electron IPC
    if (isElectron()) {
      try {
        const ipc = getIpcRenderer()
        const result = await ipc?.invoke('pastebin:set-port', { port: newPort })
        if (result?.success) {
          setCurrentPort(newPort)
          localStorage.setItem(PORT_KEY, String(newPort))
          setPortStatus({ type: 'success', message: `Port changed to ${newPort}. Server restarted.` })
          fetchServerInfo()
          return
        } else {
          setPortStatus({ type: 'error', message: result?.error || 'Failed to change port' })
          return
        }
      } catch (err: any) {
        setPortStatus({ type: 'error', message: err.message })
        return
      }
    }

    // Browser mode: save to API + localStorage
    try {
      const res = await fetch(`http://localhost:${currentPort}/api/config/port`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ port: newPort }),
        signal: AbortSignal.timeout(2000),
      })
      if (res.ok) {
        localStorage.setItem(PORT_KEY, String(newPort))
        setPortStatus({ type: 'success', message: `Port saved to ${newPort}. Restart the dev server to apply.` })
      } else {
        setPortStatus({ type: 'error', message: 'Server rejected port change' })
      }
    } catch {
      // Server not running — just save locally
      localStorage.setItem(PORT_KEY, String(newPort))
      setPortStatus({ type: 'success', message: `Port saved to ${newPort}. Will apply on next server start.` })
    }
  }

  const displayUrls = networkUrls

  return (
    <div className="space-y-6">
      {/* Server Status */}
      <div>
        <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 text-sm mb-2">Server Status</h3>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${serverRunning ? 'bg-green-500' : serverRunning === false ? 'bg-red-500' : 'bg-devhut-gray-400'}`} />
          <span className="text-sm text-devhut-gray-600 dark:text-devhut-gray-400">
            {serverRunning ? `Running on port ${currentPort}` : serverRunning === false ? 'Not running' : 'Checking...'}
          </span>
          <button
            onClick={fetchServerInfo}
            className="text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline text-xs ml-2"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Port Configuration */}
      <div>
        <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 text-sm mb-2">Server Port</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={portInput}
            onChange={(e) => { setPortInput(e.target.value); setPortStatus({ type: 'idle', message: '' }) }}
            min={1024}
            max={65535}
            className="w-28 px-3 py-1.5 border border-devhut-gray-300 dark:border-devhut-gray-600 rounded-lg text-sm text-devhut-gray-900 dark:text-devhut-gray-100 bg-white dark:bg-devhut-gray-700 focus:outline-none focus:ring-2 focus:ring-devhut-blue-500 focus:border-transparent"
          />
          <button
            onClick={handlePortChange}
            disabled={portInput === String(currentPort)}
            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-devhut-blue-600 text-white hover:bg-devhut-blue-700 disabled:bg-devhut-gray-300 dark:disabled:bg-devhut-gray-600 disabled:cursor-not-allowed transition-colors"
          >
            Apply
          </button>
        </div>
        {portStatus.message && (
          <p className={`text-xs mt-1.5 ${portStatus.type === 'error' ? 'text-red-500' : portStatus.type === 'success' ? 'text-green-600 dark:text-green-400' : 'text-devhut-gray-500'}`}>
            {portStatus.message}
          </p>
        )}
        <p className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500 mt-1">
          Range: 1024–65535. Default: {DEFAULT_PORT}
        </p>
      </div>

      {/* Network Access URLs */}
      {displayUrls.length > 0 && (
        <div>
          <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 text-sm mb-2">Network Access</h3>
          <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400 mb-2">
            Other devices on your network can access PasteBin at:
          </p>
          <div className="space-y-1.5">
            {displayUrls.map((url) => (
              <div
                key={url}
                className="flex items-center gap-2 bg-devhut-gray-50 dark:bg-devhut-gray-700 px-3 py-1.5 rounded-md"
              >
                <code className="text-xs font-mono text-devhut-blue-600 dark:text-devhut-blue-400 flex-1">{url}</code>
                <button
                  onClick={() => navigator.clipboard.writeText(url)}
                  className="text-devhut-gray-400 hover:text-devhut-blue-600 dark:hover:text-devhut-blue-400 transition-colors"
                  title="Copy"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Username */}
      <div>
        <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 text-sm mb-1">Username</h3>
        <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400 mb-2">
          Your username identifies you when posting notes. You can also change it from the PasteBin header.
        </p>
        <button
          className="text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline text-sm font-medium"
          onClick={() => {
            localStorage.removeItem('devhut:pastebin:username')
            window.location.reload()
          }}
        >
          Reset Username
        </button>
      </div>

      {/* Data */}
      <div>
        <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 text-sm mb-1">Data Storage</h3>
        <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400 mb-3">
          In server mode, pastes are stored as JSON on disk. In local-only mode, data is saved to browser localStorage.
        </p>
        <button
          className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 text-sm font-medium transition-colors"
          onClick={() => {
            if (confirm('Are you sure? This will delete all locally stored pastes.')) {
              localStorage.removeItem('devhut:module:pastebin:local-pastes')
              window.location.reload()
            }
          }}
        >
          Clear All Local Pastes
        </button>
      </div>
    </div>
  )
}
