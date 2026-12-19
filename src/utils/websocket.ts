import { getNoticeSocketTicket } from '@/api/notice'
import { getActiveBaseUrl } from '@/utils/request'
import { APP_CONFIG } from '@/config/settings'
import { getStorage } from '@/utils/storage'

export type WsStatus = 'connected' | 'connecting' | 'disconnected'

export interface NoticeSocketPayload {
  msgType?: string
  msg?: string
  data?: {
    id?: number
    action?: 'PUBLISH' | 'REVOKE' | string
    title?: string
    type?: string
    level?: string
  }
}

interface NoticeSocketListener {
  onStatusChange?: (status: WsStatus) => void
  onNotice?: (payload: NoticeSocketPayload) => void
}

const HEARTBEAT_MS = 25000
const MAX_RECONNECT_ATTEMPTS = 8

class NoticeSocketClient {
  private socketTask: UniApp.SocketTask | null = null
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectAttempts = 0
  private connectionId = 0
  private active = false
  private listener: NoticeSocketListener = {}

  setListener(listener: NoticeSocketListener): void {
    this.listener = listener
  }

  private emitStatus(status: WsStatus): void {
    this.listener.onStatusChange?.(status)
  }

  private resolveWsBaseUrl(): string {
    const apiBase = getActiveBaseUrl()
    if (/^https?:\/\//i.test(apiBase)) {
      return apiBase.replace(/^http/i, 'ws').replace(/\/+$/, '')
    }
    // #ifdef H5
    if (typeof window !== 'undefined' && window.location) {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      return `${protocol}//${window.location.host}${apiBase}`.replace(/\/+$/, '')
    }
    // #endif
    return APP_CONFIG.defaultBaseUrl.replace(/^http/i, 'ws').replace(/\/+$/, '')
  }

  async connect(): Promise<void> {
    const token = getStorage<string>(APP_CONFIG.storageKeys.token, '')
    if (!token) {
      this.disconnect()
      return
    }
    this.active = true
    this.cleanupSocketOnly()
    const currentId = ++this.connectionId
    this.emitStatus('connecting')

    try {
      const { ticket } = await getNoticeSocketTicket()
      if (!this.active || currentId !== this.connectionId || !ticket) {
        if (this.active && !ticket) {
          this.scheduleReconnect()
        }
        return
      }
      const wsUrl = `${this.resolveWsBaseUrl()}/webSocket/notice?ticket=${encodeURIComponent(ticket)}`
      const task = uni.connectSocket({
        url: wsUrl,
        complete: () => {}
      })
      this.socketTask = task

      task.onOpen(() => {
        if (currentId !== this.connectionId) return
        this.reconnectAttempts = 0
        this.emitStatus('connected')
        this.startHeartbeat()
      })

      task.onMessage((res) => {
        if (currentId !== this.connectionId || typeof res.data !== 'string') return
        if (res.data === 'pong') return
        try {
          const payload = JSON.parse(res.data) as NoticeSocketPayload
          if (payload && payload.msgType === 'NOTICE') {
            this.listener.onNotice?.(payload)
          }
        } catch {
          // 忽略非 JSON 心跳回包
        }
      })

      task.onClose((res) => {
        if (currentId !== this.connectionId) return
        this.stopHeartbeat()
        this.emitStatus('disconnected')
        const closeCode = (res as { code?: number })?.code
        if (this.active && closeCode !== 1008 && getStorage<string>(APP_CONFIG.storageKeys.token, '')) {
          this.scheduleReconnect()
        }
      })

      task.onError(() => {
        if (currentId !== this.connectionId) return
        this.stopHeartbeat()
        this.emitStatus('disconnected')
      })
    } catch (err) {
      if (currentId !== this.connectionId) return
      this.emitStatus('disconnected')
      const status = (err as { status?: number })?.status
      if (this.active && status !== 401 && status !== 403) {
        this.scheduleReconnect()
      }
    }
  }

  disconnect(): void {
    this.active = false
    this.connectionId++
    this.reconnectAttempts = 0
    this.cleanupSocketOnly()
    this.emitStatus('disconnected')
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    this.heartbeatTimer = setInterval(() => {
      if (this.socketTask) {
        this.socketTask.send({ data: 'ping' })
      }
    }, HEARTBEAT_MS)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private scheduleReconnect(): void {
    if (!this.active || this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      return
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }
    const delay = Math.min(30000, Math.pow(2, this.reconnectAttempts) * 2000)
    this.reconnectAttempts += 1
    this.reconnectTimer = setTimeout(() => {
      this.connect()
    }, delay)
  }

  private cleanupSocketOnly(): void {
    this.stopHeartbeat()
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.socketTask) {
      try {
        this.socketTask.close({})
      } catch {
        // ignore
      }
      this.socketTask = null
    }
  }
}

export const noticeSocket = new NoticeSocketClient()
