import { defineStore } from 'pinia'
import { APP_CONFIG } from '@/config/settings'
import { getInfo, login, logout } from '@/api/auth'
import { encrypt } from '@/utils/rsaEncrypt'
import { getStorage, removeStorage, setStorage } from '@/utils/storage'
import type { AuthInfoResponse, UserProfile } from '@/types/api'

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/** 纯 JS 解析 JWT payload 中的 jti（无 atob 依赖，兼容 H5 / App / 小程序） */
function extractJwtJti(rawToken: string): string {
  if (!rawToken) return ''
  const jwt = rawToken.replace(/^Bearer\s+/i, '').trim()
  const parts = jwt.split('.')
  if (parts.length < 2) return ''
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    let buffer = 0
    let bits = 0
    let decoded = ''
    for (let i = 0; i < b64.length; i++) {
      const val = B64_CHARS.indexOf(b64[i])
      if (val < 0) continue
      buffer = (buffer << 6) | val
      bits += 6
      if (bits >= 8) {
        bits -= 8
        decoded += String.fromCharCode((buffer >> bits) & 0xff)
      }
    }
    const payload = JSON.parse(decoded) as { jti?: string }
    return typeof payload?.jti === 'string' ? payload.jti : ''
  } catch {
    return ''
  }
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getStorage<string>(APP_CONFIG.storageKeys.token, ''),
    user: null as UserProfile | null,
    roles: [] as string[],
    permissions: [] as string[],
    infoLoaded: false
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token),
    currentSessionJti: (state) => extractJwtJti(state.token),
    displayName: (state) => state.user?.nickName || state.user?.username || '未登录',
    deptName: (state) => state.user?.dept?.name || '未分配部门',
    isSuperAdmin: (state) => Boolean(state.user?.isAdmin) || state.roles.includes('super_admin')
  },
  actions: {
    applyAuthInfo(info?: AuthInfoResponse | null) {
      if (!info) return
      this.user = info.user || null
      this.roles = Array.isArray(info.roles) ? info.roles : []
      this.permissions = Array.isArray(info.permissions) ? info.permissions : []
      this.infoLoaded = true
    },
    async loginWithPassword(payload: {
      username: string
      password: string
      code: string
      uuid: string
      rememberMe: boolean
    }) {
      const encryptedPassword = encrypt(payload.password)
      const res = await login({
        username: payload.username.trim(),
        password: encryptedPassword,
        code: payload.code.trim(),
        uuid: payload.uuid
      })
      this.token = res.token
      setStorage(APP_CONFIG.storageKeys.token, res.token)
      if (payload.rememberMe) {
        setStorage(APP_CONFIG.storageKeys.remember, {
          username: payload.username.trim(),
          rememberMe: true
        })
      } else {
        removeStorage(APP_CONFIG.storageKeys.remember)
      }
      this.applyAuthInfo(res.user)
      return res
    },
    async fetchUserInfo(force = false) {
      if (!this.token) {
        return null
      }
      if (this.infoLoaded && !force && this.user) {
        return this.user
      }
      const res = await getInfo()
      this.applyAuthInfo(res)
      return this.user
    },
    /** 页面准入守卫：无 Token 时跳转登录页，有 Token 时按需拉取用户信息 */
    async ensureAuth(): Promise<boolean> {
      const saved = getStorage<string>(APP_CONFIG.storageKeys.token, '')
      if (!saved) {
        this.clearSession()
        uni.reLaunch({ url: '/pages/login/index' })
        return false
      }
      this.token = saved
      if (!this.infoLoaded || !this.user) {
        try {
          await this.fetchUserInfo(true)
        } catch {
          return false
        }
      }
      return true
    },
    clearSession() {
      this.token = ''
      this.user = null
      this.roles = []
      this.permissions = []
      this.infoLoaded = false
      removeStorage(APP_CONFIG.storageKeys.token)
    },
    async logoutAndRedirect() {
      try {
        if (this.token) {
          await logout()
        }
      } catch {
        // 即使服务端退出报错也强制清理本地态
      } finally {
        this.clearSession()
        uni.reLaunch({ url: '/pages/login/index' })
      }
    }
  }
})
