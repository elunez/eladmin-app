/**
 * 跨端本地存储封装（基于 uni.getStorageSync / setStorageSync）
 */
export function getStorage<T = string>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(key)
    if (raw === '' || raw === null || raw === undefined) {
      return fallback
    }
    return raw as T
  } catch {
    return fallback
  }
}

export function setStorage(key: string, value: unknown): void {
  try {
    uni.setStorageSync(key, value)
  } catch {
    // 忽略部分私密浏览模式下的存储异常
  }
}

export function removeStorage(key: string): void {
  try {
    uni.removeStorageSync(key)
  } catch {
    // 忽略清理异常
  }
}
