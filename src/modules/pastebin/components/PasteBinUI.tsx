import { useState } from 'react'
import { usePastes } from '../hooks/usePastes'
import { isElectron } from '@/core/utils/helpers'
import PasteCard from './PasteCard'
import CreatePasteForm from './CreatePasteForm'

interface PasteBinUIProps {
  username: string
  onChangeUsername: () => void
}

export default function PasteBinUI({ username, onChangeUsername }: PasteBinUIProps) {
  const { pastes, createPaste, deletePaste, loading, serverMode, port, networkUrls, localUrl } = usePastes()
  const [newContent, setNewContent] = useState('')
  const [showUrls, setShowUrls] = useState(true)

  const handleCreate = async () => {
    if (!newContent.trim()) return
    await createPaste(newContent, username)
    setNewContent('')
  }

  const handleDelete = (id: string, pasteUsername: string) => {
    if (pasteUsername !== username) return
    deletePaste(id, username)
  }

  const sortedPastes = [...pastes].sort((a, b) => b.createdAt - a.createdAt)

  // All network URLs (localhost + LAN IPs) — already in correct order from API
  const displayUrls = networkUrls

  return (
    <div className="flex flex-col h-full bg-devhut-gray-50 dark:bg-devhut-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-devhut-gray-800 border-b border-devhut-gray-200 dark:border-devhut-gray-700 px-4 sm:px-6 py-3 sm:py-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="text-xl sm:text-2xl flex-shrink-0">📋</span>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-devhut-gray-900 dark:text-devhut-gray-100 truncate">
                Local PasteBin
              </h1>
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                <span className="text-devhut-gray-500 dark:text-devhut-gray-400 truncate">
                  <span className="hidden sm:inline">Signed in as </span>
                  <span className="font-semibold text-devhut-gray-700 dark:text-devhut-gray-300">{username}</span>
                </span>
                <button
                  onClick={onChangeUsername}
                  className="text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline text-xs flex-shrink-0"
                >
                  Change
                </button>
              </div>
            </div>
          </div>
          <div className="flex-shrink-0">
            <span
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium ${
                serverMode
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                  : 'bg-devhut-amber-100 dark:bg-devhut-amber-900/30 text-devhut-amber-700 dark:text-devhut-amber-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${serverMode ? 'bg-green-500' : 'bg-devhut-amber-500'}`} />
              {serverMode ? `Network · :${port}` : 'Local Only'}
            </span>
          </div>
        </div>
      </div>

      {/* Network URLs banner — only inside DevHut desktop app */}
      {isElectron() && showUrls && serverMode && displayUrls.length > 0 && (
        <div className="bg-devhut-blue-50 dark:bg-devhut-blue-900/20 border-b border-devhut-blue-200 dark:border-devhut-blue-800 px-6 py-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-devhut-blue-700 dark:text-devhut-blue-300 mb-1.5">
                🌐 Access from other devices on your network:
              </p>
              <div className="flex flex-wrap gap-2">
                {displayUrls.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 bg-white dark:bg-devhut-gray-800 border border-devhut-blue-200 dark:border-devhut-blue-700 rounded-md px-2.5 py-1 text-xs font-mono text-devhut-blue-600 dark:text-devhut-blue-400 hover:bg-devhut-blue-100 dark:hover:bg-devhut-blue-900/30 transition-colors"
                  >
                    <span>{url}</span>
                    <svg className="w-3 h-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
            <button
              onClick={() => setShowUrls(false)}
              className="text-devhut-blue-400 dark:text-devhut-blue-500 hover:text-devhut-blue-600 dark:hover:text-devhut-blue-300 flex-shrink-0 mt-0.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Not connected banner */}
      {serverMode === false && (
        <div className="bg-devhut-amber-50 dark:bg-devhut-amber-900/20 border-b border-devhut-amber-200 dark:border-devhut-amber-800 px-6 py-3">
          <p className="text-xs text-devhut-amber-700 dark:text-devhut-amber-300">
            ⚠️ Server not reachable on port {port}. Running in local-only mode (data saved to browser localStorage).
          </p>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-6">
        <div className="max-w-2xl mx-auto space-y-4">
          <CreatePasteForm value={newContent} onChange={setNewContent} onSubmit={handleCreate} disabled={loading} />

          {sortedPastes.length > 0 && (
            <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400">
              {sortedPastes.length} note{sortedPastes.length !== 1 ? 's' : ''}
            </p>
          )}

          <div className="space-y-3">
            {sortedPastes.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-4xl mb-3">📝</div>
                <p className="text-lg text-devhut-gray-600 dark:text-devhut-gray-400 font-medium">No notes yet</p>
                <p className="text-sm text-devhut-gray-400 dark:text-devhut-gray-500 mt-1">Be the first to share a note!</p>
              </div>
            ) : (
              sortedPastes.map((paste) => (
                <PasteCard
                  key={paste.id}
                  paste={paste}
                  isOwner={paste.username === username}
                  onDelete={() => handleDelete(paste.id, paste.username)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
