import { APP_CONFIG } from '@/config/settings'
import { getStorage } from '@/utils/storage'
import type { BackendMode } from '@/types/settings'

export interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  params?: Record<string, unknown>
  data?: unknown
  header?: Record<string, string>
  silentError?: boolean
  skipAuth?: boolean
  timeout?: number
}

export interface ApiError extends Error {
  status?: number
  data?: unknown
}

// 401 并发防重锁，避免同屏多接口同时过期反复跳登录页
let isHandling401 = false

export function getActiveBaseUrl(): string {
  // #ifdef H5
  // H5 开发态走 Vite dev proxy 避免跨域
  if (import.meta.env.DEV) {
    return ''
  }
  // #endif
  return APP_CONFIG.defaultBaseUrl
}

export function getBackendMode(): BackendMode {
  return APP_CONFIG.backendMode
}

/**
 * 将调用侧统一的 1-based 页码适配为当前后端基准（mp: 1-based，jpa: 0-based）
 */
export function adaptPageParams(params?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!params) return undefined
  const cloned: Record<string, unknown> = { ...params }
  if (typeof cloned.page === 'number') {
    const oneBased = Math.max(1, Math.floor(cloned.page))
    cloned.page = getBackendMode() === 'jpa' ? oneBased - 1 : oneBased
  }
  return cloned
}

function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return ''
  const parts: string[] = []
  Object.keys(params).forEach((key) => {
    const val = params[key]
    if (val === undefined || val === null || val === '') return
    if (Array.isArray(val)) {
      val.forEach((item) => {
        if (item !== undefined && item !== null && item !== '') {
          parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`)
        }
      })
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`)
    }
  })
  return parts.join('&')
}

export function resolveApiUrl(path: string, params?: Record<string, unknown>): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  const base = getActiveBaseUrl()
  const query = buildQueryString(adaptPageParams(params))
  const full = `${base}${cleanPath}`
  return query ? `${full}${full.includes('?') ? '&' : '?'}${query}` : full
}

function showErrorToast(message: string): void {
  uni.showToast({
    title: message.slice(0, 48),
    icon: 'none',
    duration: 2800
  })
}

function handleUnauthorized(): void {
  if (isHandling401) return
  isHandling401 = true
  try {
    uni.removeStorageSync(APP_CONFIG.storageKeys.token)
  } catch {
    // ignore
  }
  showErrorToast('登录状态已过期，请重新登录')
  setTimeout(() => {
    uni.reLaunch({
      url: '/pages/login/index',
      complete: () => {
        setTimeout(() => {
          isHandling401 = false
        }, 600)
      }
    })
  }, 300)
}

/**
 * 统一跨端 HTTP 请求封装（基于 uni.request）
 */
export function request<T = unknown>(options: RequestOptions): Promise<T> {
  const method = options.method || 'GET'
  const url = resolveApiUrl(options.url, options.params)
  const header: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.header || {})
  }

  if (!options.skipAuth) {
    const token = getStorage<string>(APP_CONFIG.storageKeys.token, '')
    if (token) {
      header.Authorization = token
    }
  }

  return new Promise<T>((resolve, reject) => {
    uni.request({
      url,
      method,
      data: options.data as AnyObject,
      header,
      timeout: options.timeout || APP_CONFIG.timeout,
      success: (res) => {
        const statusCode = res.statusCode || 0
        const body = res.data as Record<string, unknown> | undefined
        const bizStatus = typeof body?.status === 'number' ? body.status : statusCode

        if (statusCode >= 200 && statusCode < 300 && (bizStatus < 400 || bizStatus === statusCode)) {
          resolve(res.data as T)
          return
        }

        const errMessage =
          (typeof body?.message === 'string' && body.message.trim()) ||
          (statusCode === 403
            ? '当前账号无权执行该操作'
            : statusCode === 429
              ? '请求过于频繁，请稍后再试'
              : `请求失败 (${statusCode || bizStatus})`)

        if (statusCode === 401 || bizStatus === 401) {
          handleUnauthorized()
        } else if (!options.silentError) {
          showErrorToast(errMessage)
        }

        const err: ApiError = new Error(errMessage)
        err.status = statusCode || bizStatus
        err.data = body
        reject(err)
      },
      fail: (err) => {
        const msg = err.errMsg?.includes('timeout') ? '网络请求超时，请检查后端连接' : '网络连接失败，请核对服务器地址'
        if (!options.silentError) {
          showErrorToast(msg)
        }
        reject(new Error(msg))
      }
    })
  })
}

/**
 * 跨端文件上传封装（用于头像更新与文件存储上传）
 */
export function uploadFile<T = unknown>(
  path: string,
  filePath: string,
  name = 'file',
  formData?: Record<string, unknown>
): Promise<T> {
  const url = resolveApiUrl(path)
  const token = getStorage<string>(APP_CONFIG.storageKeys.token, '')
  const header: Record<string, string> = {}
  if (token) {
    header.Authorization = token
  }

  return new Promise<T>((resolve, reject) => {
    uni.uploadFile({
      url,
      filePath,
      name,
      formData,
      header,
      success: (res) => {
        let parsed: Record<string, unknown> | string = res.data
        try {
          parsed = JSON.parse(res.data)
        } catch {
          // 保留纯文本
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(parsed as T)
          return
        }
        const msg =
          typeof parsed === 'object' && parsed && typeof parsed.message === 'string'
            ? parsed.message
            : `上传失败 (${res.statusCode})`
        if (res.statusCode === 401) {
          handleUnauthorized()
        } else {
          showErrorToast(msg)
        }
        reject(new Error(msg))
      },
      fail: () => {
        showErrorToast('文件上传失败，请检查网络')
        reject(new Error('文件上传失败'))
      }
    })
  })
}
