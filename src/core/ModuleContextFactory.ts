import { ModuleContext, Permission } from './types/module'
import { StorageManager } from './StorageManager'
import { PermissionManager } from './PermissionManager'
import { useSharedStore } from './store'
import { Logo } from './ui/Logo'
import { useTheme } from './hooks/useTheme'
import { getIpcRenderer } from './utils/helpers'

export function createModuleContext(
  moduleId: string,
  permissions: Permission[],
  permManager: PermissionManager,
  storage: StorageManager
): ModuleContext {
  const hasPermission = (perm: Permission) =>
    permManager.hasPermission(moduleId, perm)
  const theme = useTheme()

  return {
    moduleId,
    permissions,
    hasPermission,

    storage: {
      save: (key, data) => {
        if (!hasPermission('storage:write')) {
          throw new Error(`Module ${moduleId} lacks 'storage:write' permission`)
        }
        return storage.saveModuleData(moduleId, key, data)
      },
      load: async (key) => {
        if (!hasPermission('storage:read')) {
          throw new Error(`Module ${moduleId} lacks 'storage:read' permission`)
        }
        const data = await storage.loadModuleData(moduleId)
        return data[key]
      },
      loadAll: () => {
        if (!hasPermission('storage:read')) {
          throw new Error(`Module ${moduleId} lacks 'storage:read' permission`)
        }
        return storage.loadModuleData(moduleId)
      },
    },

    ipc: {
      invoke: (channel, data) => {
        if (!hasPermission('ipc')) {
          throw new Error(`Module ${moduleId} lacks 'ipc' permission`)
        }
        const ipc = getIpcRenderer()
        if (ipc) {
          return ipc.invoke(`module:${moduleId}:${channel}`, data)
        }
        return Promise.reject(new Error('IPC not available (not in Electron)'))
      },
    },

    sharedStore: {
      get: (key) => useSharedStore.getState().getGlobalData(key),
    },

    logger: {
      log: (...args: any[]) => console.log(`[${moduleId}]`, ...args),
      error: (...args: any[]) => console.error(`[${moduleId}]`, ...args),
      warn: (...args: any[]) => console.warn(`[${moduleId}]`, ...args),
    },

    assets: {
      Logo,
      logoSvgPath: '/logo.svg',
    },

    theme,
  }
}
