import { create } from 'zustand'
import { StorageManager } from './StorageManager'

export type ThemeMode = 'light' | 'dark' | 'system'

export interface SharedState {
  globalData: Record<string, any>
  moduleStatuses: Record<string, boolean>
  themeMode: ThemeMode
  resolvedTheme: 'light' | 'dark'
  initialized: boolean

  setGlobalData: (key: string, value: any) => Promise<void>
  getGlobalData: (key: string) => any
  setModuleStatus: (moduleId: string, enabled: boolean) => Promise<void>
  getModuleStatus: (moduleId: string) => boolean
  setThemeMode: (mode: ThemeMode) => void
  hydrate: () => Promise<void>
}

const storage = new StorageManager()

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  return mode === 'system' ? getSystemTheme() : mode
}

function applyThemeToDOM(resolved: 'light' | 'dark') {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
  }
}

export const useSharedStore = create<SharedState>()((set, get) => ({
  globalData: {},
  moduleStatuses: {},
  themeMode: 'system' as ThemeMode,
  resolvedTheme: 'light' as 'light' | 'dark',
  initialized: false,

  setGlobalData: async (key, value) => {
    set((state) => ({ globalData: { ...state.globalData, [key]: value } }))
    await storage.saveSharedData(get().globalData)
  },

  getGlobalData: (key) => get().globalData[key],

  setModuleStatus: async (moduleId, enabled) => {
    set((state) => ({
      moduleStatuses: { ...state.moduleStatuses, [moduleId]: enabled },
    }))
    await storage.saveModuleStatuses(get().moduleStatuses)
  },

  getModuleStatus: (moduleId) => get().moduleStatuses[moduleId] ?? true,

  setThemeMode: (mode: ThemeMode) => {
    const resolved = resolveTheme(mode)
    applyThemeToDOM(resolved)
    set({ themeMode: mode, resolvedTheme: resolved })
    localStorage.setItem('devhut:theme', mode)
  },

  hydrate: async () => {
    try {
      const [globalData, moduleStatuses] = await Promise.all([
        storage.loadSharedData(),
        storage.loadModuleStatuses(),
      ])
      const savedTheme = (localStorage.getItem('devhut:theme') as ThemeMode) || 'system'
      const resolved = resolveTheme(savedTheme)
      applyThemeToDOM(resolved)
      set({ globalData, moduleStatuses, themeMode: savedTheme, resolvedTheme: resolved, initialized: true })
    } catch (err) {
      console.error('[Store] Hydration failed:', err)
      set({ initialized: true })
    }
  },
}))

// Listen for system theme changes
if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const state = useSharedStore.getState()
    if (state.themeMode === 'system') {
      const resolved = getSystemTheme()
      applyThemeToDOM(resolved)
      useSharedStore.setState({ resolvedTheme: resolved })
    }
  })
}
