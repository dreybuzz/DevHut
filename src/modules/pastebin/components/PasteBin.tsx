import { useEffect, useState } from 'react'
import { ModuleComponentProps } from '@/core/types/module'
import { isElectron, getIpcRenderer } from '@/core/utils/helpers'
import PasteBinUI from './PasteBinUI'
import UsernamePrompt from './UsernamePrompt'

const USERNAME_KEY = 'devhut:pastebin:username'

export default function PasteBin({ context }: ModuleComponentProps) {
  const [username, setUsername] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      // 1. Check localStorage
      const stored = localStorage.getItem(USERNAME_KEY)
      if (stored) {
        setUsername(stored)
        setLoading(false)
        return
      }

      // 2. In Electron, try system username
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
          console.log('[PasteBin] Could not get system username')
        }
      }

      // 3. No username found — will show prompt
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
      <div className="flex items-center justify-center h-full bg-devhut-gray-50 dark:bg-devhut-gray-900">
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

  // No username stored → always show the prompt
  if (!username) {
    return <UsernamePrompt onSubmit={handleUsernameSet} />
  }

  return <PasteBinUI username={username} onChangeUsername={() => {
    localStorage.removeItem(USERNAME_KEY)
    setUsername(null)
  }} />
}
