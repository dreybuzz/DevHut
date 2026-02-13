import { useParams, useNavigate } from 'react-router-dom'
import { Card } from '@/core/ui'
import { moduleRegistry } from '@/core/ModuleRegistry'
import { useSharedStore } from '@/core/store'

export default function ModuleSettingsPage() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const navigate = useNavigate()
  const { moduleStatuses } = useSharedStore()

  if (!moduleId) {
    navigate('/settings')
    return null
  }

  const mod = moduleRegistry.getModule(moduleId)

  if (!mod) {
    return (
      <div className="flex items-center justify-center h-full bg-devhut-gray-50 dark:bg-devhut-gray-900">
        <div className="text-center">
          <div className="text-4xl mb-3">🔍</div>
          <p className="text-lg text-devhut-gray-600 dark:text-devhut-gray-400 font-medium">Module not found</p>
          <button onClick={() => navigate('/settings')} className="mt-4 text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline text-sm">
            Back to Settings
          </button>
        </div>
      </div>
    )
  }

  const enabled = moduleStatuses[moduleId] !== false
  const { config } = mod

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-white dark:bg-devhut-gray-800 border-b border-devhut-gray-200 dark:border-devhut-gray-700 px-8 py-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/modules/${moduleId}`)}
            className="text-devhut-gray-400 hover:text-devhut-gray-600 dark:hover:text-devhut-gray-300 p-1 rounded transition-colors"
            title="Back to module"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="text-3xl">{config.icon || '📦'}</span>
          <div>
            <h1 className="text-2xl font-bold text-devhut-gray-900 dark:text-devhut-gray-100">{config.name} Settings</h1>
            <p className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400">{config.description}</p>
          </div>
        </div>
      </div>

      <div className="p-8 max-w-3xl space-y-8">
        {/* Module Info */}
        <section>
          <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-4">Module Info</h2>
          <Card hoverable={false}>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-devhut-gray-500 dark:text-devhut-gray-400">Version</span>
                <p className="font-medium text-devhut-gray-900 dark:text-devhut-gray-100">{config.version}</p>
              </div>
              {config.author && (
                <div>
                  <span className="text-devhut-gray-500 dark:text-devhut-gray-400">Author</span>
                  <p className="font-medium text-devhut-gray-900 dark:text-devhut-gray-100">{config.author}</p>
                </div>
              )}
              <div>
                <span className="text-devhut-gray-500 dark:text-devhut-gray-400">Status</span>
                <p className={`font-medium ${enabled ? 'text-green-600 dark:text-green-400' : 'text-devhut-gray-400'}`}>
                  {enabled ? 'Enabled' : 'Disabled'}
                </p>
              </div>
              <div>
                <span className="text-devhut-gray-500 dark:text-devhut-gray-400">Module ID</span>
                <p className="font-mono text-xs text-devhut-gray-700 dark:text-devhut-gray-300 bg-devhut-gray-100 dark:bg-devhut-gray-700 px-2 py-1 rounded w-fit mt-0.5">{config.id}</p>
              </div>
            </div>

            {config.permissions.length > 0 && (
              <div className="mt-4 pt-4 border-t border-devhut-gray-200 dark:border-devhut-gray-700">
                <span className="text-sm text-devhut-gray-500 dark:text-devhut-gray-400">Permissions</span>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {config.permissions.map((perm) => (
                    <span key={perm} className="text-xs bg-devhut-blue-50 dark:bg-devhut-blue-900/30 text-devhut-blue-600 dark:text-devhut-blue-300 px-2 py-0.5 rounded-full font-medium">
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </section>

        {/* Module-specific Settings */}
        {mod.SettingsComponent ? (
          <section>
            <h2 className="text-lg font-semibold text-devhut-gray-900 dark:text-devhut-gray-100 mb-4">Configuration</h2>
            <Card hoverable={false}>
              <mod.SettingsComponent
                moduleId={moduleId}
                enabled={enabled}
                onToggle={async (val) => {
                  await moduleRegistry.toggleModule(moduleId, val)
                }}
              />
            </Card>
          </section>
        ) : (
          <Card hoverable={false}>
            <div className="text-center py-6">
              <p className="text-devhut-gray-500 dark:text-devhut-gray-400 text-sm">
                This module has no additional settings.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
