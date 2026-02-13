import { getIpcRenderer, isElectron } from './utils/helpers'

/**
 * StorageManager abstracts persistence.
 * In Electron: uses IPC to main process for JSON file I/O.
 * In Browser: falls back to localStorage.
 */
export class StorageManager {
  private prefix = 'devhut:'

  async saveModuleData(moduleId: string, key: string, data: any): Promise<void> {
    const ipc = getIpcRenderer()
    if (ipc) {
      await ipc.invoke('storage:saveModuleData', {
        moduleId,
        fileName: `${moduleId}.json`,
        key,
        data,
      })
    } else {
      // localStorage fallback
      const storeKey = `${this.prefix}module:${moduleId}`
      const existing = JSON.parse(localStorage.getItem(storeKey) || '{}')
      existing[key] = data
      localStorage.setItem(storeKey, JSON.stringify(existing))
    }
  }

  async loadModuleData(moduleId: string): Promise<Record<string, any>> {
    const ipc = getIpcRenderer()
    if (ipc) {
      return ipc.invoke('storage:loadModuleData', { moduleId })
    } else {
      const storeKey = `${this.prefix}module:${moduleId}`
      return JSON.parse(localStorage.getItem(storeKey) || '{}')
    }
  }

  async saveSharedData(data: Record<string, any>): Promise<void> {
    const ipc = getIpcRenderer()
    if (ipc) {
      await ipc.invoke('storage:saveSharedData', { data })
    } else {
      localStorage.setItem(`${this.prefix}shared`, JSON.stringify(data))
    }
  }

  async loadSharedData(): Promise<Record<string, any>> {
    const ipc = getIpcRenderer()
    if (ipc) {
      return ipc.invoke('storage:loadSharedData')
    } else {
      return JSON.parse(localStorage.getItem(`${this.prefix}shared`) || '{}')
    }
  }

  async saveModuleStatuses(statuses: Record<string, boolean>): Promise<void> {
    const ipc = getIpcRenderer()
    if (ipc) {
      await ipc.invoke('storage:saveModuleStatuses', { statuses })
    } else {
      localStorage.setItem(`${this.prefix}statuses`, JSON.stringify(statuses))
    }
  }

  async loadModuleStatuses(): Promise<Record<string, boolean>> {
    const ipc = getIpcRenderer()
    if (ipc) {
      return ipc.invoke('storage:loadModuleStatuses')
    } else {
      return JSON.parse(localStorage.getItem(`${this.prefix}statuses`) || '{}')
    }
  }
}
