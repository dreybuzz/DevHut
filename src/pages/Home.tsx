import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Logo, Card } from '@/core/ui'
import { moduleRegistry } from '@/core/ModuleRegistry'
import { useSharedStore } from '@/core/store'
import { Module } from '@/core/types/module'

export default function Home() {
  const [modules, setModules] = useState<Module[]>([])
  const { moduleStatuses } = useSharedStore()
  const navigate = useNavigate()

  useEffect(() => {
    setModules(moduleRegistry.getAllModules())
  }, [moduleStatuses])

  const enabledModules = modules.filter((m) => moduleStatuses[m.config.id] !== false)
  const disabledModules = modules.filter((m) => moduleStatuses[m.config.id] === false)

  return (
    <div className="h-full overflow-y-auto">
      {/* Hero */}
      <div className="bg-devhut-gradient px-8 py-12">
        <div className="max-w-3xl">
          <div className="flex items-center gap-4 mb-4">
            <Logo size="xl" />
            <div>
              <h1 className="text-3xl font-bold text-white">DevHut</h1>
              <p className="text-devhut-blue-200 text-sm">Your modular developer tool suite</p>
            </div>
          </div>
          <p className="text-blue-100 text-sm max-w-lg">
            A platform for running multiple developer utilities locally. Each tool is a self-contained module with its own state, storage, and UI.
          </p>
        </div>
      </div>

      {/* Module grid */}
      <div className="p-8">
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-4">
            Active Modules
            <span className="text-sm font-normal text-devhut-gray-400 dark:text-devhut-gray-500 ml-2">({enabledModules.length})</span>
          </h2>

          {enabledModules.length === 0 ? (
            <Card padding="lg" hoverable={false}>
              <div className="text-center py-8">
                <div className="text-3xl mb-2">📦</div>
                <p className="text-devhut-gray-600 dark:text-devhut-gray-400 font-medium">No modules enabled</p>
                <p className="text-sm text-devhut-gray-400 dark:text-devhut-gray-500 mt-1">
                  Enable modules in{' '}
                  <button onClick={() => navigate('/settings')} className="text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline">
                    Settings
                  </button>
                </p>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {enabledModules.map((mod) => (
                <Card key={mod.config.id} className="cursor-pointer group" padding="none">
                  <button onClick={() => navigate(`/modules/${mod.config.id}`)} className="w-full text-left p-5">
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{mod.config.icon || '📦'}</span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 group-hover:text-devhut-blue-600 dark:group-hover:text-devhut-blue-400 transition-colors">
                          {mod.config.name}
                        </h3>
                        <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400 mt-0.5 line-clamp-2">{mod.config.description}</p>
                        <div className="flex items-center gap-2 mt-3">
                          <span className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500">v{mod.config.version}</span>
                          {mod.config.author && (
                            <>
                              <span className="text-devhut-gray-300 dark:text-devhut-gray-600">·</span>
                              <span className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500">{mod.config.author}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <svg className="w-5 h-5 text-devhut-gray-300 dark:text-devhut-gray-600 group-hover:text-devhut-blue-400 transition-colors flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                </Card>
              ))}
            </div>
          )}
        </section>

        {disabledModules.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-4">
              Disabled Modules
              <span className="text-sm font-normal text-devhut-gray-400 dark:text-devhut-gray-500 ml-2">({disabledModules.length})</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {disabledModules.map((mod) => (
                <Card key={mod.config.id} hoverable={false} className="opacity-60">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl grayscale">{mod.config.icon || '📦'}</span>
                    <div>
                      <h3 className="font-medium text-devhut-gray-600 dark:text-devhut-gray-400">{mod.config.name}</h3>
                      <p className="text-xs text-devhut-gray-400 dark:text-devhut-gray-500">Disabled</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
