<script setup lang="ts">
import { onHide, onLaunch, onShow } from '@dcloudio/uni-app'
import { useAppStore, useNoticeStore, useUserStore } from '@/stores'

const appStore = useAppStore()
const userStore = useUserStore()
const noticeStore = useNoticeStore()

onLaunch(() => {
  appStore.loadSiteConfig()
  appStore.applyTabBarTheme()
  if (userStore.isLoggedIn) {
    userStore.fetchUserInfo().catch(() => {})
    noticeStore.refreshUnreadCount()
    noticeStore.initRealtime()
  }
})

onShow(() => {
  appStore.applyTabBarTheme()
  if (userStore.isLoggedIn) {
    noticeStore.refreshUnreadCount()
    if (noticeStore.wsStatus === 'disconnected') {
      noticeStore.initRealtime()
    }
  }
})

onHide(() => {
  // 退入后台时释放实时长连接以节省移动端电量，保留未读角标，切回前台自动重连
  if (noticeStore.wsStatus !== 'disconnected') {
    noticeStore.pauseRealtime()
  }
})
</script>

<style lang="scss">
@import './styles/theme.scss';
</style>
