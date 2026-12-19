import { getActiveBaseUrl } from '@/utils/request'

export type ToneType = 'green' | 'blue' | 'teal' | 'amber' | 'red' | 'slate'

export interface HealthMeta {
  label: string
  tone: ToneType
  color: string
}

/** 百分比指标（CPU / 内存 / JVM / 磁盘）健康度分级 */
export function getUsageHealth(percent?: number): HealthMeta {
  const val = Number(percent) || 0
  if (val >= 85) {
    return { label: '告警', tone: 'red', color: '#ef4444' }
  }
  if (val >= 70) {
    return { label: '偏高', tone: 'amber', color: '#f59e0b' }
  }
  if (val >= 50) {
    return { label: '正常', tone: 'blue', color: '#1677ff' }
  }
  return { label: '健康', tone: 'green', color: '#10b981' }
}

/** 缓存命中率健康度分级（越高越优） */
export function getHitRateHealth(percent?: number): HealthMeta {
  const val = Number(percent) || 0
  if (val >= 90) {
    return { label: '优秀', tone: 'green', color: '#10b981' }
  }
  if (val >= 75) {
    return { label: '正常', tone: 'blue', color: '#1677ff' }
  }
  return { label: '偏低', tone: 'amber', color: '#f59e0b' }
}

export function formatPercent(val?: number, digits = 1): string {
  const n = Number(val)
  if (!Number.isFinite(n)) return '0.0'
  return Math.max(0, Math.min(100, n)).toFixed(digits)
}

export function formatNumber(val?: number): string {
  const n = Number(val)
  if (!Number.isFinite(n)) return '0'
  return n.toLocaleString('zh-CN')
}

export function formatLoadAverage(arr?: number[]): string {
  if (!Array.isArray(arr) || arr.length === 0) return '-'
  const valid = arr.filter((v) => typeof v === 'number' && v >= 0)
  if (valid.length === 0) return '-'
  return valid.map((v) => v.toFixed(2)).join(' / ')
}

export function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

export function stripHtml(html?: string): string {
  if (!html) return ''
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function getAvatarUrl(avatarName?: string): string {
  if (!avatarName) return ''
  if (/^https?:\/\//i.test(avatarName)) return avatarName
  const base = getActiveBaseUrl()
  return `${base}/avatar/${avatarName}`
}

export function copyText(text: string, successTip = '已复制到剪贴板'): void {
  if (!text) return
  uni.setClipboardData({
    data: text,
    success: () => {
      uni.showToast({ title: successTip, icon: 'none' })
    }
  })
}

export function maskPhone(phone?: string): string {
  if (!phone || phone.length < 7) return phone || '-'
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

export function formatShortTime(timeStr?: string): string {
  if (!timeStr) return '-'
  return timeStr.length >= 16 ? timeStr.slice(5, 16) : timeStr
}

export function formatSessionId(sessionId?: string): string {
  if (!sessionId) return '-'
  const idx = sessionId.lastIndexOf(':')
  const raw = idx >= 0 ? sessionId.slice(idx + 1) : sessionId
  return raw.length > 14 ? `${raw.slice(0, 8)}...${raw.slice(-4)}` : raw
}
