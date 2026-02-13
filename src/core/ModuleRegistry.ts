import { Module, ModuleContext } from './types/module'
import { ModuleLoader } from './ModuleLoader'
import { PermissionManager } from './PermissionManager'
import { StorageManager } from './StorageManager'
import { createModuleContext } from './ModuleContextFactory'
import { useSharedStore } from './store'

export class ModuleRegistry {
  private loader: ModuleLoader
  private permManager: PermissionManager
  private storage: StorageManager
  private contexts: Map<string, ModuleContext> = new Map()
  private _initialized = false

  constructor() {
    this.loader = new ModuleLoader()
    this.permManager = new PermissionManager()
    this.storage = new StorageManager()
  }

  get initialized() {
    return this._initialized
  }

  async initialize(): Promise<void> {
    if (this._initialized) return

    console.log('[ModuleRegistry] Initializing...')

    // Load module definitions
    await this.loader.loadModules()

    // Setup permissions for each module
    for (const mod of this.loader.getAllModules()) {
      this.permManager.setPermissions(mod.config.id, mod.config.permissions)
    }

    // Hydrate shared state from disk
    await useSharedStore.getState().hydrate()

    // Initialize enabled modules
    const statuses = useSharedStore.getState().moduleStatuses
    for (const mod of this.loader.getAllModules()) {
      const enabled = statuses[mod.config.id] !== false

      if (enabled && mod.initialize) {
        const ctx = this.getOrCreateContext(mod.config.id)
        try {
          await mod.initialize(ctx)
          console.log(`[ModuleRegistry] Initialized: ${mod.config.id}`)
        } catch (err) {
          console.error(`[ModuleRegistry] Init failed for ${mod.config.id}:`, err)
        }
      }
    }

    this._initialized = true
    console.log('[ModuleRegistry] Ready')
  }

  getOrCreateContext(moduleId: string): ModuleContext {
    if (!this.contexts.has(moduleId)) {
      const context = createModuleContext(
        moduleId,
        this.permManager.getPermissions(moduleId),
        this.permManager,
        this.storage
      )
      this.contexts.set(moduleId, context)
    }
    return this.contexts.get(moduleId)!
  }

  getModule(id: string): Module | undefined {
    return this.loader.getModule(id)
  }

  getAllModules(): Module[] {
    return this.loader.getAllModules()
  }

  async toggleModule(moduleId: string, enabled: boolean): Promise<void> {
    const mod = this.getModule(moduleId)
    if (!mod) {
      throw new Error(`Module ${moduleId} not found`)
    }

    await useSharedStore.getState().setModuleStatus(moduleId, enabled)

    if (enabled && mod.onEnable) {
      const ctx = this.getOrCreateContext(moduleId)
      try {
        await mod.onEnable(ctx)
      } catch (err) {
        console.error(`[ModuleRegistry] onEnable failed for ${moduleId}:`, err)
      }
    } else if (!enabled && mod.onDisable) {
      try {
        await mod.onDisable()
      } catch (err) {
        console.error(`[ModuleRegistry] onDisable failed for ${moduleId}:`, err)
      }
    }
  }
}

// Singleton instance
export const moduleRegistry = new ModuleRegistry()
