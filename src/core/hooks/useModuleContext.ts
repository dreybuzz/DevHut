import { createContext, useContext } from 'react'
import { ModuleContext } from '@/core/types/module'

export const ModuleContextValue = createContext<ModuleContext | null>(null)

export function useModuleContext(): ModuleContext {
  const context = useContext(ModuleContextValue)
  if (!context) {
    throw new Error('useModuleContext must be used within a ModuleContextProvider')
  }
  return context
}
