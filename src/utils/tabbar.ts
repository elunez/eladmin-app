const TAB_BAR_ROUTES = new Set([
  'pages/workbench/index',
  'pages/ops/index',
  'pages/messages/index',
  'pages/profile/index'
])

/**
 * 判断当前栈顶页面是否属于底部 TabBar 页面，避免在子页/登录页调用 TabBar API 产生未捕获 Promise 拒绝
 */
export function isCurrentTabBarPage(): boolean {
  try {
    const pages = getCurrentPages()
    if (!pages || pages.length === 0) return false
    const top = pages[pages.length - 1]
    const route = (top?.route || '').replace(/^\/+/, '')
    return TAB_BAR_ROUTES.has(route)
  } catch {
    return false
  }
}

export function safeSetTabBarStyle(options: UniApp.SetTabBarStyleOptions): void {
  if (!isCurrentTabBarPage()) return
  try {
    uni.setTabBarStyle({
      ...options,
      fail: () => {}
    })
  } catch {
    // 忽略平台不支持或切页竞态
  }
}

export function safeSyncTabBarBadge(index: number, count: number): void {
  if (!isCurrentTabBarPage()) return
  try {
    if (count > 0) {
      uni.setTabBarBadge({
        index,
        text: count > 99 ? '99+' : String(count),
        fail: () => {}
      })
    } else {
      uni.removeTabBarBadge({
        index,
        fail: () => {}
      })
    }
  } catch {
    // 忽略非 Tab 页或切页竞态
  }
}

/**
 * 按权限动态控制指定 TabBar 项显隐（H5 / App 原生支持 visible；微信小程序原生不支持时由页面内无权限态兜底）
 */
export function safeSetTabBarItemVisible(index: number, visible: boolean): void {
  if (!isCurrentTabBarPage()) return
  try {
    uni.setTabBarItem({
      index,
      visible,
      fail: () => {}
    })
  } catch {
    // 忽略非 Tab 页或平台不支持情况
  }
}
