import { Module, ModuleConfig } from './types/module'

export class ModuleLoader {
  private modules: Map<string, Module> = new Map()
  private configs: Map<string, ModuleConfig> = new Map()

  async loadModules(): Promise<void> {
    // Hardcoded for MVP - can be extended with import.meta.glob() later
    const moduleImports: Record<string, () => Promise<any>> = {
      pastebin: () => import('../modules/pastebin/index'),
    }

    for (const [name, importFn] of Object.entries(moduleImports)) {
      try {
        const mod = await importFn()
        const moduleExport: Module = mod.default || mod[name]

        if (!moduleExport?.config) {
          console.warn(`[ModuleLoader] ${name} missing config`)
          continue
        }

        this.modules.set(moduleExport.config.id, moduleExport)
        this.configs.set(moduleExport.config.id, moduleExport.config)
        console.log(`[ModuleLoader] Loaded module: ${moduleExport.config.id}`)
      } catch (err) {
        console.error(`[ModuleLoader] Failed to load ${name}:`, err)
      }
    }
  }

  getModule(id: string): Module | undefined {
    return this.modules.get(id)
  }

  getAllModules(): Module[] {
    return Array.from(this.modules.values())
  }

  getModuleConfig(id: string): ModuleConfig | undefined {
    return this.configs.get(id)
  }
}
