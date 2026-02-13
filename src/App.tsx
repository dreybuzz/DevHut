import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { moduleRegistry } from '@/core/ModuleRegistry'
import Layout from '@/pages/Layout'
import Home from '@/pages/Home'
import Settings from '@/pages/Settings'
import ModulePage from '@/pages/ModulePage'
import ModuleSettingsPage from '@/pages/ModuleSettingsPage'
import NotFound from '@/pages/NotFound'
import { Logo } from '@/core/ui'

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen bg-devhut-gray-50 dark:bg-devhut-gray-900">
      <div className="text-center">
        <Logo size="xl" className="justify-center mb-4" />
        <div className="flex items-center gap-2 justify-center">
          <svg className="animate-spin h-5 w-5 text-devhut-blue-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-devhut-gray-500 dark:text-devhut-gray-400 text-sm">Initializing DevHut...</span>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const init = async () => {
      try {
        await moduleRegistry.initialize()
      } catch (err) {
        console.error('Failed to initialize:', err)
      }
      setReady(true)
    }
    init()
  }, [])

  if (!ready) return <LoadingScreen />

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="settings" element={<Settings />} />
          <Route path="modules/:moduleId" element={<ModulePage />} />
          <Route path="modules/:moduleId/settings" element={<ModuleSettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
