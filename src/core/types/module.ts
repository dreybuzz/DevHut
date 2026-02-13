import React from 'react'

// Permission types
export type Permission =
  | 'fs:read'
  | 'fs:write'
  | 'network'
  | 'storage:read'
  | 'storage:write'
  | 'ipc'

// Module metadata
export interface ModuleConfig {
  id: string
  name: string
  description: string
  version: string
  icon?: string
  author?: string
  permissions: Permission[]
}

// Module storage interface
export interface ModuleStorage {
  save: (key: string, data: any) => Promise<void>
  load: (key: string) => Promise<any>
  loadAll: () => Promise<Record<string, any>>
}

// Module IPC interface
export interface ModuleIPC {
  invoke: (channel: string, data?: any) => Promise<any>
}

// Read-only shared data access
export interface SharedStore {
  get: (key: string) => any
}

// Logger interface
export interface Logger {
  log: (...args: any[]) => void
  error: (...args: any[]) => void
  warn: (...args: any[]) => void
}

// Theme colors interface
export interface ThemeColors {
  primary: Record<string, string>
  accent: Record<string, string>
  tertiary: Record<string, string>
  neutral: Record<string, string>
  success: string
  warning: string
  error: string
  info: string
}

// Theme interface
export interface Theme {
  colors: ThemeColors
  gradients: {
    primary: string
    accent: string
    blend: string
  }
  getPrimaryColor: (intensity: 'light' | 'normal' | 'dark') => string
  getAccentColor: (intensity: 'light' | 'normal' | 'dark') => string
}

// Logo component props
export interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  showText?: boolean
}

// Context passed to every module
export interface ModuleContext {
  moduleId: string
  permissions: Permission[]
  hasPermission: (perm: Permission) => boolean
  storage: ModuleStorage
  ipc: ModuleIPC
  sharedStore: SharedStore
  logger: Logger
  assets: {
    Logo: React.ComponentType<LogoProps>
    logoSvgPath: string
  }
  theme: Theme
}

// React component props
export interface ModuleComponentProps {
  context: ModuleContext
}

export interface ModuleSettingsProps {
  moduleId: string
  enabled: boolean
  onToggle: (enabled: boolean) => Promise<void>
}

// Module definition (what each module exports)
export interface Module {
  config: ModuleConfig
  Component: React.ComponentType<ModuleComponentProps>
  SettingsComponent?: React.ComponentType<ModuleSettingsProps>
  initialize?: (context: ModuleContext) => Promise<void>
  onEnable?: (context: ModuleContext) => Promise<void>
  onDisable?: () => Promise<void>
}
