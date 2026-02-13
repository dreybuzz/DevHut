import { useState, useEffect } from 'react'
import { Logo, Card } from '@/core/ui'
import { moduleRegistry } from '@/core/ModuleRegistry'
import { useSharedStore, ThemeMode } from '@/core/store'
import { Module } from '@/core/types/module'

const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
  { value: 'system', label: 'System', icon: '💻' },
]

export default function Settings() {
  const [modules, setModules] = useState<Module[]>([])
  const { moduleStatuses, themeMode, setThemeMode } = useSharedStore()

  useEffect(() => {
    setModules(moduleRegistry.getAllModules())
  }, [])

  const toggleModule = async (moduleId: string) => {
    const current = moduleStatuses[moduleId] !== false
    await moduleRegistry.toggleModule(moduleId, !current)
  }

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-white dark:bg-devhut-gray-800 border-b border-devhut-gray-200 dark:border-devhut-gray-700 px-8 py-6">
        <div className="flex items-center gap-3">
          <svg className="w-8 h-8 text-devhut-gray-600 dark:text-devhut-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <div>
            <h1 className="text-2xl font-bold text-devhut-gray-900 dark:text-devhut-gray-100">General Settings</h1>
            <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400">Appearance, modules, and preferences</p>
          </div>
        </div>
      </div>

      <div className="p-8 max-w-3xl space-y-10">
        {/* Appearance / Theme */}
        <section>
          <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-4">Appearance</h2>
          <Card hoverable={false}>
            <div>
              <h3 className="font-medium text-devhut-gray-900 dark:text-devhut-gray-100 mb-1 text-sm">Theme</h3>
              <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400 mb-4">
                Choose how DevHut looks. System will follow your OS preference.
              </p>
              <div className="flex gap-3">
                {themeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setThemeMode(opt.value)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 text-sm font-medium transition-all ${
                      themeMode === opt.value
                        ? 'border-devhut-blue-500 bg-devhut-blue-50 text-devhut-blue-700 dark:bg-devhut-blue-900/30 dark:text-devhut-blue-300 dark:border-devhut-blue-400'
                        : 'border-devhut-gray-200 dark:border-devhut-gray-600 text-devhut-gray-600 dark:text-devhut-gray-400 hover:border-devhut-gray-300 dark:hover:border-devhut-gray-500'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </section>

        {/* Modules */}
        <section>
          <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-1">Modules</h2>
          <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400 mb-4">Enable or disable modules. Module-specific settings are available on each module's own settings page.</p>
          <div className="space-y-3">
            {modules.map((mod) => {
              const enabled = moduleStatuses[mod.config.id] !== false
              return (
                <Card key={mod.config.id} padding="none" hoverable={false}>
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl flex-shrink-0">{mod.config.icon || '📦'}</span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 text-sm">{mod.config.name}</h3>
                        <p className="text-xs text-devhut-gray-500 dark:text-devhut-gray-400 truncate">{mod.config.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleModule(mod.config.id)}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-devhut-blue-500 focus:ring-offset-2 dark:focus:ring-offset-devhut-gray-800 ${
                        enabled ? 'bg-devhut-blue-600' : 'bg-devhut-gray-300 dark:bg-devhut-gray-600'
                      }`}
                      role="switch"
                      aria-checked={enabled}
                    >
                      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </Card>
              )
            })}
          </div>
        </section>

        {/* About */}
        <section>
          <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-4">About</h2>
          <Card hoverable={false}>
            <div className="flex items-center gap-4">
              <Logo size="lg" />
              <div>
                <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100">DevHut</h3>
                <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400">Version 1.0.0 · Built by Dammy</p>
                <p className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500 mt-1">Open-source modular developer tool suite</p>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </div>
  )
}
