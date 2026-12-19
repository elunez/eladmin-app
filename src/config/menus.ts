import { APP_CONFIG } from '@/config/settings'
import { useAppStore } from '@/stores/app'
import { hasPermission } from '@/utils/permission'
import { getStorage, setStorage } from '@/utils/storage'
import type { IconName } from '@/utils/icons'

/** 首页常用应用最大展示数（配合第 8 格「全部应用」组成 4x2 对称网格） */
export const MAX_WORKBENCH_PINNED = 7

/** 少权限账号默认自动填充的最少常用数（配合「全部应用」凑齐 4x1 对称首行） */
const MIN_DEFAULT_PINNED = 3

export type MenuRouteType = 'page' | 'tab' | 'opsTab'

export interface MenuItemConfig {
  /** 唯一标识（用于持久化自定义常用顺序） */
  key: string
  /** 展示名称（建议 2~4 个中文字） */
  label: string
  /** 矢量图标名 */
  icon: IconName
  /** 浅色主题图标底色 */
  bg: string
  /** 深色主题图标底色 */
  darkBg: string
  /** 图标主色 */
  color: string
  /** 所需权限码（字符串或任一命中数组；省略表示登录即可访问） */
  permission?: string | string[]
  /** 跳转方式 */
  routeType: MenuRouteType
  /** 目标页面路径或运维 Tab 键 */
  target: string
  /** 运维日志子标签（仅 routeType === 'opsTab' 且 target === 'logs' 生效） */
  opsLogSubTab?: 'error' | 'login'
  /** 是否默认置顶到工作台首页 */
  defaultPinned?: boolean
  /** 默认置顶排序权重（越小越靠前） */
  pinPriority?: number
  /** 搜索关键词（支持拼音首字母、英文或别名检索） */
  keywords?: string[]
}

export interface MenuGroupConfig {
  /** 分组唯一标识 */
  id: string
  /** 分组展示标题 */
  name: string
  /** 分组内菜单项 */
  items: MenuItemConfig[]
}

export interface ResolvedMenuGroup {
  id: string
  name: string
  items: MenuItemConfig[]
}

/**
 * 移动端工作台与「全部应用」统一菜单注册表
 * 后续新增业务模块时，直接在此处追加分组或菜单项即可自动接入权限过滤、工作台置顶与全文搜索
 */
export const WORKBENCH_MENU_GROUPS: MenuGroupConfig[] = [
  {
    id: 'ops',
    name: '运维监控',
    items: [
      {
        key: 'server',
        label: '服务监控',
        icon: 'server',
        bg: '#ebf3ff',
        darkBg: 'rgba(22, 119, 255, 0.18)',
        color: '#1677ff',
        permission: 'monitor:list',
        routeType: 'opsTab',
        target: 'server',
        defaultPinned: true,
        pinPriority: 10,
        keywords: ['cpu', '内存', 'jvm', '磁盘', '服务器', 'monitor']
      },
      {
        key: 'cache',
        label: '缓存监控',
        icon: 'cache',
        bg: '#f0fdfa',
        darkBg: 'rgba(13, 148, 136, 0.18)',
        color: '#0d9488',
        permission: 'cache:list',
        routeType: 'opsTab',
        target: 'cache',
        defaultPinned: true,
        pinPriority: 20,
        keywords: ['redis', '命中率', '缓存']
      },
      {
        key: 'online',
        label: '在线用户',
        icon: 'online',
        bg: '#f0f9ff',
        darkBg: 'rgba(2, 132, 199, 0.18)',
        color: '#0284c7',
        permission: 'online:list',
        routeType: 'opsTab',
        target: 'online',
        defaultPinned: true,
        pinPriority: 40,
        keywords: ['会话', '强退', '踢人', 'online']
      },
      {
        key: 'jobs',
        label: '定时任务',
        icon: 'clock',
        bg: '#fffbeb',
        darkBg: 'rgba(217, 119, 6, 0.18)',
        color: '#d97706',
        permission: 'timing:list',
        routeType: 'opsTab',
        target: 'jobs',
        defaultPinned: true,
        pinPriority: 50,
        keywords: ['quartz', 'cron', '调度', '任务']
      },
      {
        key: 'error-logs',
        label: '异常日志',
        icon: 'alert',
        bg: '#fef2f2',
        darkBg: 'rgba(220, 38, 38, 0.18)',
        color: '#dc2626',
        permission: 'errorLog:list',
        routeType: 'opsTab',
        target: 'logs',
        opsLogSubTab: 'error',
        defaultPinned: true,
        pinPriority: 60,
        keywords: ['报错', '堆栈', 'error', '告警']
      },
      {
        key: 'login-logs',
        label: '登录日志',
        icon: 'log-in',
        bg: '#eef2ff',
        darkBg: 'rgba(79, 70, 229, 0.18)',
        color: '#4f46e5',
        permission: 'loginLog:list',
        routeType: 'opsTab',
        target: 'logs',
        opsLogSubTab: 'login',
        defaultPinned: false,
        pinPriority: 80,
        keywords: ['解锁', '登录失败', 'login', '审计']
      },
      {
        key: 'job-logs',
        label: '任务日志',
        icon: 'file-text',
        bg: '#f1f5f9',
        darkBg: 'rgba(100, 116, 139, 0.22)',
        color: '#475569',
        permission: 'timing:list',
        routeType: 'page',
        target: '/pages/ops/job-logs',
        defaultPinned: false,
        pinPriority: 90,
        keywords: ['执行记录', '调度日志', 'quartz']
      }
    ]
  },
  {
    id: 'org',
    name: '组织与消息',
    items: [
      {
        key: 'users',
        label: '用户管理',
        icon: 'users',
        bg: '#eef2ff',
        darkBg: 'rgba(79, 70, 229, 0.18)',
        color: '#4f46e5',
        permission: 'user:list',
        routeType: 'page',
        target: '/pages/users/index',
        defaultPinned: true,
        pinPriority: 30,
        keywords: ['成员', '账号', '启停', '重置密码', 'user']
      },
      {
        key: 'messages',
        label: '消息通知',
        icon: 'bell',
        bg: '#ecfdf5',
        darkBg: 'rgba(5, 150, 105, 0.18)',
        color: '#059669',
        routeType: 'tab',
        target: '/pages/messages/index',
        defaultPinned: false,
        pinPriority: 110,
        keywords: ['公告', '站内信', '未读', 'notice']
      }
    ]
  },
  {
    id: 'personal',
    name: '个人与安全',
    items: [
      {
        key: 'my-audit',
        label: '我的日志',
        icon: 'history',
        bg: '#f1f5f9',
        darkBg: 'rgba(100, 116, 139, 0.22)',
        color: '#475569',
        routeType: 'page',
        target: '/pages/profile/audit',
        defaultPinned: true,
        pinPriority: 70,
        keywords: ['操作记录', '个人审计', 'audit']
      },
      {
        key: 'my-login',
        label: '登录记录',
        icon: 'log-in',
        bg: '#f0fdfa',
        darkBg: 'rgba(15, 118, 110, 0.18)',
        color: '#0f766e',
        routeType: 'page',
        target: '/pages/profile/audit?tab=login',
        defaultPinned: false,
        pinPriority: 85,
        keywords: ['历史登录', '设备', '安全审计']
      },
      {
        key: 'profile-edit',
        label: '基本资料',
        icon: 'user',
        bg: '#ebf3ff',
        darkBg: 'rgba(22, 119, 255, 0.18)',
        color: '#1677ff',
        routeType: 'page',
        target: '/pages/profile/edit',
        defaultPinned: false,
        pinPriority: 100,
        keywords: ['昵称', '手机', '个人信息']
      },
      {
        key: 'security',
        label: '账号安全',
        icon: 'shield',
        bg: '#fff7ed',
        darkBg: 'rgba(234, 88, 12, 0.18)',
        color: '#ea580c',
        routeType: 'page',
        target: '/pages/profile/security',
        defaultPinned: false,
        pinPriority: 95,
        keywords: ['修改密码', '绑定邮箱', '安全设置']
      }
    ]
  }
]

/** 按当前登录账号权限过滤可见分组 */
export function getVisibleMenuGroups(): ResolvedMenuGroup[] {
  return WORKBENCH_MENU_GROUPS.map((group) => ({
    id: group.id,
    name: group.name,
    items: group.items.filter((item) => !item.permission || hasPermission(item.permission))
  })).filter((group) => group.items.length > 0)
}

/** 扁平获取当前账号全部可见菜单 */
export function getVisibleMenus(): MenuItemConfig[] {
  return getVisibleMenuGroups().flatMap((group) => group.items)
}

/** 按用户维度读取本地保存的常用菜单键列表（null 表示尚未自定义） */
export function getSavedPinnedMenuKeys(username?: string): string[] | null {
  const scope = (username || 'default').trim() || 'default'
  const storeMap = getStorage<Record<string, string[]>>(APP_CONFIG.storageKeys.pinnedMenus, {})
  if (!storeMap || typeof storeMap !== 'object' || !Array.isArray(storeMap[scope])) {
    return null
  }
  return storeMap[scope]
}

/** 按用户维度保存自定义常用菜单键列表 */
export function savePinnedMenuKeys(username: string | undefined, keys: string[]): void {
  const scope = (username || 'default').trim() || 'default'
  const storeMap = getStorage<Record<string, string[]>>(APP_CONFIG.storageKeys.pinnedMenus, {})
  const nextMap: Record<string, string[]> =
    storeMap && typeof storeMap === 'object' ? { ...storeMap } : {}
  nextMap[scope] = keys.slice(0, MAX_WORKBENCH_PINNED)
  setStorage(APP_CONFIG.storageKeys.pinnedMenus, nextMap)
}

/** 清除当前账号的自定义常用菜单配置，恢复系统默认 */
export function resetPinnedMenuKeys(username?: string): void {
  const scope = (username || 'default').trim() || 'default'
  const storeMap = getStorage<Record<string, string[]>>(APP_CONFIG.storageKeys.pinnedMenus, {})
  if (!storeMap || typeof storeMap !== 'object') return
  const nextMap = { ...storeMap }
  delete nextMap[scope]
  setStorage(APP_CONFIG.storageKeys.pinnedMenus, nextMap)
}

/** 计算当前账号的默认置顶菜单（少权限账号自动补足至 3 项，配合「全部应用」凑齐 4x1） */
export function getDefaultPinnedMenus(visibleMenus: MenuItemConfig[]): MenuItemConfig[] {
  const sortedByPriority = [...visibleMenus].sort(
    (a, b) => (a.pinPriority ?? 999) - (b.pinPriority ?? 999)
  )
  const preferred = sortedByPriority.filter((item) => item.defaultPinned)
  if (preferred.length >= MIN_DEFAULT_PINNED) {
    return preferred.slice(0, MAX_WORKBENCH_PINNED)
  }

  const picked = [...preferred]
  for (const item of sortedByPriority) {
    if (picked.length >= Math.min(MIN_DEFAULT_PINNED, visibleMenus.length)) break
    if (!picked.some((p) => p.key === item.key)) {
      picked.push(item)
    }
  }
  return picked.slice(0, MAX_WORKBENCH_PINNED)
}

/** 解析当前工作台最终展示的常用菜单列表（优先用户自定义，过滤已失效权限） */
export function resolvePinnedMenus(
  visibleMenus: MenuItemConfig[],
  username?: string
): MenuItemConfig[] {
  const savedKeys = getSavedPinnedMenuKeys(username)
  if (savedKeys === null) {
    return getDefaultPinnedMenus(visibleMenus)
  }
  const byKey = new Map(visibleMenus.map((item) => [item.key, item]))
  const resolved: MenuItemConfig[] = []
  for (const key of savedKeys) {
    const found = byKey.get(key)
    if (found && !resolved.some((r) => r.key === found.key)) {
      resolved.push(found)
    }
    if (resolved.length >= MAX_WORKBENCH_PINNED) break
  }
  // 若用户自定义列表中的菜单均已无权限或被清空，兜底回退到默认常用
  if (resolved.length === 0 && visibleMenus.length > 0) {
    return getDefaultPinnedMenus(visibleMenus)
  }
  return resolved
}

/** 按关键词过滤分组菜单 */
export function filterMenuGroups(
  groups: ResolvedMenuGroup[],
  keyword: string
): ResolvedMenuGroup[] {
  const kw = keyword.trim().toLowerCase()
  if (!kw) return groups
  return groups
    .map((group) => {
      const groupMatched = group.name.toLowerCase().includes(kw)
      const items = groupMatched
        ? group.items
        : group.items.filter((item) => {
            if (item.label.toLowerCase().includes(kw)) return true
            if (item.key.toLowerCase().includes(kw)) return true
            return (item.keywords || []).some((k) => k.toLowerCase().includes(kw))
          })
      return { ...group, items }
    })
    .filter((group) => group.items.length > 0)
}

/** 统一执行菜单跳转动作 */
export function navigateToMenu(item: MenuItemConfig): void {
  if (item.routeType === 'opsTab') {
    const appStore = useAppStore()
    appStore.setPendingOpsTab(item.target, item.opsLogSubTab || '')
    uni.switchTab({ url: '/pages/ops/index' })
    return
  }
  if (item.routeType === 'tab') {
    uni.switchTab({ url: item.target })
    return
  }
  uni.navigateTo({ url: item.target })
}
