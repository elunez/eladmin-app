import { defineStore } from 'pinia'
import { getUnreadCount, markAllNoticeRead } from '@/api/notice'
import type { WsStatus } from '@/utils/websocket'
import { safeSyncTabBarBadge } from '@/utils/tabbar'
import type { UserNoticeVo } from '@/types/api'

export const useNoticeStore = defineStore('notice', {
  state: () => ({
    unreadCount: 0,
    rawUnreadCount: 0,
    demoReadIds: [] as number[],
    demoAllRead: false,
    wsStatus: 'disconnected' as WsStatus,
    lastPushTick: 0,
    lastPushTitle: ''
  }),
  getters: {
    unreadDisplay: (state) => (state.unreadCount > 99 ? '99+' : String(state.unreadCount))
  },
  actions: {
    syncTabBarBadge() {
      safeSyncTabBarBadge(2, this.unreadCount)
    },
    setUnreadCount(count: number) {
      this.unreadCount = Math.max(0, Number(count) || 0)
      this.syncTabBarBadge()
    },
    isDemoRead(id?: number): boolean {
      return this.demoAllRead || (id != null && this.demoReadIds.includes(id))
    },
    syncDemoUnreadCount() {
      if (this.demoAllRead) {
        this.setUnreadCount(0)
        return
      }
      this.setUnreadCount(Math.max(0, this.rawUnreadCount - this.demoReadIds.length))
    },
    applyDemoReadState(list: UserNoticeVo[]): UserNoticeVo[] {
      if (!Array.isArray(list)) return []
      return list.map((item) => {
        if (!item) return item
        if (this.isDemoRead(item.id)) {
          return { ...item, read: true }
        }
        return item
      })
    },
    markDemoRead(id: number) {
      if (id && !this.demoReadIds.includes(id)) {
        this.demoReadIds.push(id)
      }
      this.syncDemoUnreadCount()
    },
    async refreshUnreadCount() {
      try {
        const res = await getUnreadCount()
        this.rawUnreadCount = Math.max(0, Number(res?.count) || 0)
        this.syncDemoUnreadCount()
      } catch {
        // 忽略后台静默刷新异常
      }
    },
    async markAllRead() {
      await markAllNoticeRead()
      this.demoAllRead = true
      this.setUnreadCount(0)
      this.lastPushTick = Date.now()
    },
    initRealtime() {
      // 演示环境后端已关闭 WebSocket 通道，避免无效 403 重连，仅通过 HTTP 刷新未读数
      this.wsStatus = 'disconnected'
    },
    pauseRealtime() {
      this.wsStatus = 'disconnected'
    },
    stopRealtime() {
      this.wsStatus = 'disconnected'
      this.rawUnreadCount = 0
      this.demoReadIds = []
      this.demoAllRead = false
      this.setUnreadCount(0)
    }
  }
})
