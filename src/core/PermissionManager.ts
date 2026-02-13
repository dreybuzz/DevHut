import { Permission } from './types/module'

export class PermissionManager {
  private grantedPermissions: Map<string, Set<Permission>> = new Map()

  setPermissions(moduleId: string, permissions: Permission[]): void {
    this.grantedPermissions.set(moduleId, new Set(permissions))
  }

  hasPermission(moduleId: string, permission: Permission): boolean {
    const perms = this.grantedPermissions.get(moduleId)
    return perms?.has(permission) ?? false
  }

  getPermissions(moduleId: string): Permission[] {
    const perms = this.grantedPermissions.get(moduleId)
    return perms ? Array.from(perms) : []
  }
}
