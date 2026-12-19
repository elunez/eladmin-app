import { defineStore } from 'pinia'
import { APP_CONFIG } from '@/config/settings'
import { getSiteConfig } from '@/api/auth'
import { getStorage, setStorage } from '@/utils/storage'
import { safeSetTabBarItemVisible, safeSetTabBarStyle } from '@/utils/tabbar'
import { hasAnyOpsPermission } from '@/utils/permission'
import type { SitePublicConfig, ThemeMode } from '@/types/settings'

let siteConfigPromise: Promise<void> | null = null

export const useAppStore = defineStore('app', {
  state: () => ({
    themeMode: (getStorage<string>(APP_CONFIG.storageKeys.themeMode, 'light') === 'dark'
      ? 'dark'
      : 'light') as ThemeMode,
    siteConfig: getStorage<SitePublicConfig>(APP_CONFIG.storageKeys.siteConfig, {
      title: APP_CONFIG.defaultTitle,
      footerTxt: '© 2018-2026 Zheng Jie · Apache License 2.0',
      caseNumber: ''
    }),
    siteConfigLoaded: false,
    /** 跨页面切换运维监控默认子标签（如工作台点击缓存监控直达缓存 Tab） */
    pendingOpsTab: '' as string,
    /** 跨页面切换运维日志子标签（error 异常日志 / login 登录日志） */
    pendingOpsLogSubTab: '' as '' | 'error' | 'login'
  }),
  getters: {
    isDark: (state) => state.themeMode === 'dark',
    themeClass: (state) => (state.themeMode === 'dark' ? 'theme-dark' : ''),
    backendMode: () => APP_CONFIG.backendMode,
    siteTitle: (state) => state.siteConfig.title || APP_CONFIG.defaultTitle
  },
  actions: {
    setThemeMode(mode: ThemeMode) {
      this.themeMode = mode
      setStorage(APP_CONFIG.storageKeys.themeMode, mode)
      this.applyTabBarTheme()
    },
    toggleTheme() {
      this.setThemeMode(this.themeMode === 'dark' ? 'light' : 'dark')
    },
    applyTabBarTheme() {
      const dark = this.themeMode === 'dark'
      safeSetTabBarStyle({
        color: dark ? '#94A3B8' : '#64748B',
        selectedColor: dark ? '#3B82F6' : '#1677FF',
        backgroundColor: dark ? '#151E2E' : '#FFFFFF',
        borderStyle: dark ? 'white' : 'black'
      })
      safeSetTabBarItemVisible(1, hasAnyOpsPermission())
    },
    syncOpsTabVisibility() {
      safeSetTabBarItemVisible(1, hasAnyOpsPermission())
    },
    setPendingOpsTab(tab: string, logSubTab: '' | 'error' | 'login' = '') {
      this.pendingOpsTab = tab
      this.pendingOpsLogSubTab = logSubTab
    },
    consumePendingOpsTab(): string {
      const tab = this.pendingOpsTab
      this.pendingOpsTab = ''
      return tab
    },
    consumePendingOpsLogSubTab(): '' | 'error' | 'login' {
      const sub = this.pendingOpsLogSubTab
      this.pendingOpsLogSubTab = ''
      return sub
    },
    async loadSiteConfig(force = false) {
      if (this.siteConfigLoaded && !force) return
      if (siteConfigPromise) return siteConfigPromise
      siteConfigPromise = getSiteConfig()
        .then((res) => {
          if (res && res.title) {
            this.siteConfig = res
            setStorage(APP_CONFIG.storageKeys.siteConfig, res)
          }
          this.siteConfigLoaded = true
        })
        .catch(() => {
          // 站点公开配置失败时保持默认值
        })
        .finally(() => {
          siteConfigPromise = null
        })
      return siteConfigPromise
    }
  }
})
