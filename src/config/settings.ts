import type { BackendMode } from '@/types/settings'

/**
 * 与 eladmin-mp / eladmin-jpa 后端私钥对应的默认 RSA 公钥
 * 如后端替换了 rsa.private_key，请同步更新此处公钥
 */
export const RSA_PUBLIC_KEY =
  'MFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBANL378k3RiZHWx5AfJqdH9xRNBmD9wGD' +
  '2iRe41HdTNF8RUhNnHit5NpMNtGL0NPTSSpPjjI1kJfVorRvaQerUgkCAwEAAQ=='

export const APP_CONFIG = {
  /** 应用默认标题 */
  defaultTitle: 'ELADMIN',
  /** 当前应用版本 */
  appVersion: 'v1.0.0',
  /** 接口请求超时时间（毫秒） */
  timeout: 20000,
  /** 服务与缓存监控默认轮询间隔（毫秒，移动端采用低耗 10 秒） */
  defaultPollInterval: 10000,
  /** 本地存储键名前缀 */
  storageKeys: {
    token: 'eladmin_app_token',
    remember: 'eladmin_app_remember',
    themeMode: 'eladmin_app_theme_mode',
    siteConfig: 'eladmin_app_site_config',
    pinnedMenus: 'eladmin_app_pinned_menus'
  },
  /** 后端分页基准模式（由 .env 配置：mp 1-based / jpa 0-based） */
  backendMode: ((import.meta.env.VITE_APP_BACKEND_MODE || 'mp') === 'jpa' ? 'jpa' : 'mp') as BackendMode,
  /** 后端接口根地址（由 .env 配置；H5 开发态走 Vite 代理） */
  defaultBaseUrl: (import.meta.env.VITE_APP_BASE_API || 'http://127.0.0.1:8000').replace(/\/+$/, '')
}
