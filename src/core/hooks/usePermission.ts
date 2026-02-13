import { Permission } from '@/core/types/module'
import { useModuleContext } from './useModuleContext'

export function usePermission(permission: Permission): boolean {
  const context = useModuleContext()
  return context.hasPermission(permission)
}
