import { useUserStore } from '@/stores/user'

/**
 * 判断当前账号是否为超级管理员（不硬编码 'admin'，遵循 super_admin 与 isAdmin 规范）
 */
export function isSuperAdmin(): boolean {
  const userStore = useUserStore()
  if (userStore.user?.isAdmin) {
    return true
  }
  return userStore.roles.includes('super_admin')
}

/**
 * 校验当前账号是否具备给定任一权限码
 */
export function hasPermission(required: string | string[]): boolean {
  if (isSuperAdmin()) {
    return true
  }
  const userStore = useUserStore()
  const perms = userStore.permissions || []
  const list = Array.isArray(required) ? required : [required]
  if (list.length === 0) {
    return false
  }
  return list.some((code) => perms.includes(code))
}

/**
 * 校验当前账号是否具备给定全部权限码
 */
export function hasAllPermissions(required: string[]): boolean {
  if (isSuperAdmin()) {
    return true
  }
  const userStore = useUserStore()
  const perms = userStore.permissions || []
  return required.every((code) => perms.includes(code))
}

/**
 * 判断是否至少拥有一个运维监控子模块权限
 */
export function hasAnyOpsPermission(): boolean {
  return hasPermission(['monitor:list', 'cache:list', 'online:list', 'errorLog:list', 'loginLog:list', 'timing:list'])
}
