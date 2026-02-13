import { useState } from 'react'
import { Paste } from '../types'
import { formatDate } from '@/core/utils/helpers'

interface PasteCardProps {
  paste: Paste
  isOwner: boolean
  onDelete: () => void
}

export default function PasteCard({ paste, isOwner, onDelete }: PasteCardProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      // clipboard API only works on HTTPS or localhost
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(paste.content)
      } else {
        // Fallback for HTTP on LAN
        const ta = document.createElement('textarea')
        ta.value = paste.content
        ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px'
        document.body.appendChild(ta)
        ta.focus()
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Last resort: prompt user
      window.prompt('Copy this text:', paste.content)
    }
  }

  return (
    <div className="bg-white dark:bg-devhut-gray-800 rounded-xl shadow-sm border border-devhut-gray-200 dark:border-devhut-gray-700 hover:shadow-md transition-shadow overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center px-3 sm:px-4 py-2.5 sm:py-3 border-b border-devhut-gray-100 dark:border-devhut-gray-700/50">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-devhut-blue-100 dark:bg-devhut-blue-900/40 flex items-center justify-center text-xs font-bold text-devhut-blue-600 dark:text-devhut-blue-400 flex-shrink-0">
            {paste.username.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <span className="font-semibold text-xs sm:text-sm text-devhut-gray-900 dark:text-devhut-gray-100 truncate">{paste.username}</span>
            <span className="text-[10px] sm:text-xs text-devhut-gray-400 dark:text-devhut-gray-500 ml-1.5 sm:ml-2">{formatDate(paste.createdAt)}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopy}
            className="text-devhut-gray-400 hover:text-devhut-blue-600 dark:hover:text-devhut-blue-400 p-1.5 rounded-md hover:bg-devhut-blue-50 dark:hover:bg-devhut-blue-900/30 transition-colors"
            title="Copy to clipboard"
          >
            {copied ? (
              <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            )}
          </button>
          {isOwner && (
            <button
              onClick={onDelete}
              className="text-devhut-gray-400 hover:text-red-600 dark:hover:text-red-400 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              title="Delete"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      </div>
      {/* Content */}
      <div className="p-3 sm:p-4">
        <pre className="text-xs sm:text-sm text-devhut-gray-800 dark:text-devhut-gray-200 whitespace-pre-wrap break-words font-mono bg-devhut-gray-50 dark:bg-devhut-gray-900 p-2.5 sm:p-3 rounded-lg border border-devhut-gray-100 dark:border-devhut-gray-700">
          {paste.content}
        </pre>
      </div>
    </div>
  )
}
