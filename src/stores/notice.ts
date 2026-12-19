import { defineStore } from 'pinia'
import { getUnreadCount, markAllNoticeRead } from '@/api/notice'
import { noticeSocket, type NoticeSocketPayload, type WsStatus } from '@/utils/websocket'
import { safeSyncTabBarBadge } from '@/utils/tabbar'

export const useNoticeStore = defineStore('notice', {
  state: () => ({
    unreadCount: 0,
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
    async refreshUnreadCount() {
      try {
        const res = await getUnreadCount()
        this.setUnreadCount(Number(res?.count) || 0)
      } catch {
        // 忽略后台静默刷新异常
      }
    },
    async markAllRead() {
      await markAllNoticeRead()
      this.setUnreadCount(0)
      this.lastPushTick = Date.now()
    },
    initRealtime() {
      noticeSocket.setListener({
        onStatusChange: (status) => {
          this.wsStatus = status
        },
        onNotice: (payload: NoticeSocketPayload) => {
          this.refreshUnreadCount()
          this.lastPushTick = Date.now()
          const action = payload.data?.action
          const title = payload.data?.title || payload.msg || '收到一条新消息'
          if (action === 'PUBLISH') {
            this.lastPushTitle = title
            uni.showToast({
              title: `新消息：${title.slice(0, 20)}`,
              icon: 'none',
              duration: 2600
            })
          }
        }
      })
      noticeSocket.connect()
    },
    pauseRealtime() {
      noticeSocket.disconnect()
    },
    stopRealtime() {
      noticeSocket.disconnect()
      this.setUnreadCount(0)
    }
  }
})
