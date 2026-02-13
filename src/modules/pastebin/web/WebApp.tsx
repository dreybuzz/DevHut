import { useEffect, useState } from 'react'
import { isElectron, getIpcRenderer } from '@/core/utils/helpers'
import PasteBinUI from '../components/PasteBinUI'
import UsernamePrompt from '../components/UsernamePrompt'

const USERNAME_KEY = 'devhut:pastebin:username'

/**
 * Standalone PasteBin app for the web client.
 * Identical logic to the DevHut module wrapper (PasteBin.tsx),
 * but without the ModuleContext dependency — so it can be built
 * and served independently on any browser.
 */
export default function WebApp() {
  const [username, setUsername] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      const stored = localStorage.getItem(USERNAME_KEY)
      if (stored) {
        setUsername(stored)
        setLoading(false)
        return
      }

      // In Electron, try system username (won't trigger in browser)
      if (isElectron()) {
        try {
          const ipc = getIpcRenderer()
          const sysUsername = await ipc?.invoke('pastebin:system-username')
          if (sysUsername) {
            localStorage.setItem(USERNAME_KEY, sysUsername)
            setUsername(sysUsername)
            setLoading(false)
            return
          }
        } catch {
          // ignore
        }
      }

      setLoading(false)
    }
    init()
  }, [])

  const handleUsernameSet = (name: string) => {
    localStorage.setItem(USERNAME_KEY, name)
    setUsername(name)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-devhut-gray-50 dark:bg-devhut-gray-900">
        <div className="flex items-center gap-3">
          <svg className="animate-spin h-5 w-5 text-devhut-blue-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-devhut-gray-600 dark:text-devhut-gray-400">Loading PasteBin...</span>
        </div>
      </div>
    )
  }

  if (!username) {
    return <UsernamePrompt onSubmit={handleUsernameSet} />
  }

  return (
    <PasteBinUI
      username={username}
      onChangeUsername={() => {
        localStorage.removeItem(USERNAME_KEY)
        setUsername(null)
      }}
    />
  )
}
