import { useParams, useNavigate } from 'react-router-dom'
import { moduleRegistry } from '@/core/ModuleRegistry'
import { useSharedStore } from '@/core/store'

export default function ModulePage() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const navigate = useNavigate()
  const { moduleStatuses } = useSharedStore()

  if (!moduleId) {
    navigate('/')
    return null
  }

  const mod = moduleRegistry.getModule(moduleId)

  if (!mod) {
    return (
      <div className="flex items-center justify-center h-full bg-devhut-gray-50 dark:bg-devhut-gray-900">
        <div className="text-center">
          <div className="text-4xl mb-3">🔍</div>
          <p className="text-lg text-devhut-gray-600 dark:text-devhut-gray-400 font-medium">Module not found</p>
          <p className="text-sm text-devhut-gray-400 dark:text-devhut-gray-500 mt-1">
            Module "{moduleId}" doesn't exist or failed to load.
          </p>
          <button onClick={() => navigate('/')} className="mt-4 text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline text-sm">
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const enabled = moduleStatuses[moduleId] !== false
  if (!enabled) {
    return (
      <div className="flex items-center justify-center h-full bg-devhut-gray-50 dark:bg-devhut-gray-900">
        <div className="text-center">
          <div className="text-4xl mb-3">⏸️</div>
          <p className="text-lg text-devhut-gray-600 dark:text-devhut-gray-400 font-medium">{mod.config.name} is disabled</p>
          <p className="text-sm text-devhut-gray-400 dark:text-devhut-gray-500 mt-1">
            Enable it in{' '}
            <button onClick={() => navigate('/settings')} className="text-devhut-blue-600 dark:text-devhut-blue-400 hover:underline">
              Settings
            </button>
          </p>
        </div>
      </div>
    )
  }

  const context = moduleRegistry.getOrCreateContext(moduleId)
  const ModuleComponent = mod.Component

  return (
    <div className="h-full">
      <ModuleComponent context={context} />
    </div>
  )
}
