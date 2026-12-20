<template>
  <view class="page-root workbench-page" :class="appStore.themeClass">
    <!-- 顶部问候栏 -->
    <view class="workbench-top">
      <view class="user-greet" @tap="goTab('/pages/profile/index')">
        <image v-if="avatarUrl" :src="avatarUrl" class="avatar-img" mode="aspectFill" />
        <view v-else class="avatar-fallback">
          <text class="avatar-initial">{{ userInitial }}</text>
        </view>
        <view class="greet-meta">
          <text class="greet-title ellipsis-1">{{ greeting }}，{{ userStore.displayName }}</text>
          <view class="greet-sub-row">
            <text class="dept-chip ellipsis-1">{{ userStore.deptName }}</text>
            <text v-if="userStore.isSuperAdmin" class="dept-chip is-admin">超级管理员</text>
            <text class="greet-date tabular">{{ todayLabel }}</text>
          </view>
        </view>
      </view>
      <view class="bell-btn" @tap="goTab('/pages/messages/index')">
        <AppIcon name="bell" :color="appStore.isDark ? '#e2e8f0' : '#334155'" :size="36" />
        <view v-if="noticeStore.unreadCount > 0" class="bell-badge tabular">
          <text>{{ noticeStore.unreadDisplay }}</text>
        </view>
      </view>
    </view>

    <view class="workbench-body">
      <!-- 运行概览（仅具备运维监控权限时展示，无运维权限直接进入常用应用） -->
      <template v-if="showOpsPulse">
        <view class="section-head is-first">
          <text class="section-title">运行概览</text>
          <text class="section-link" @tap="goOpsTab('server')">实时巡检 ›</text>
        </view>

        <view class="el-card pulse-card" @tap="goOpsTab('server')">
          <view class="pulse-grid tabular">
            <view class="pulse-cell">
              <text class="pulse-val" :class="cpuToneClass">{{ cpuText }}</text>
              <text class="pulse-lbl">CPU</text>
            </view>
            <view class="pulse-cell">
              <text class="pulse-val" :class="memToneClass">{{ memText }}</text>
              <text class="pulse-lbl">内存</text>
            </view>
            <view class="pulse-cell">
              <text class="pulse-val is-emerald">{{ redisHitText }}</text>
              <text class="pulse-lbl">Redis</text>
            </view>
            <view class="pulse-cell">
              <text class="pulse-val">{{ onlineCountText }}</text>
              <text class="pulse-lbl">在线</text>
            </view>
          </view>

          <view class="pulse-foot tabular">
            <view class="pulse-status">
              <view class="live-dot" :class="{ warn: hasHealthWarning }" />
              <text class="pulse-meta pulse-meta-host ellipsis-1">{{ opsStatusFootText }}</text>
            </view>
            <text class="pulse-meta pulse-meta-sync">{{ lastSyncTime }} 同步</text>
          </view>
        </view>
      </template>

      <!-- 常用应用（最多 7+1 格，少于等于 3 项自动收为对称列） -->
      <view v-if="visibleMenus.length > 0" class="section-head" :class="{ 'is-first': !showOpsPulse }">
        <text class="section-title">常用应用</text>
        <text class="section-link" @tap="goAllApps">全部 {{ visibleMenus.length }} 项 ›</text>
      </view>

      <view v-if="visibleMenus.length > 0" class="el-card quick-card">
        <view class="quick-grid" :class="quickGridColsClass">
          <view
            v-for="item in pinnedMenus"
            :key="item.key"
            class="quick-item"
            @tap="handleQuickTap(item)"
          >
            <view
              class="quick-icon"
              :style="{ backgroundColor: appStore.isDark ? item.darkBg : item.bg }"
            >
              <AppIcon :name="item.icon" :color="item.color" :size="40" />
            </view>
            <text class="quick-name">{{ item.label }}</text>
          </view>

          <view v-if="showAllAppsTile" class="quick-item" @tap="goAllApps">
            <view class="quick-icon is-more">
              <AppIcon
                name="grid"
                :color="appStore.isDark ? '#94a3b8' : '#475569'"
                :size="38"
              />
            </view>
            <text class="quick-name is-more">全部应用</text>
          </view>
        </view>
      </view>

      <!-- 最新消息（近期公告与站内信） -->
      <view class="section-head">
        <text class="section-title">最新消息</text>
        <text class="section-link" @tap="goTab('/pages/messages/index')">查看全部 ›</text>
      </view>

      <view v-if="noticeFeedList.length > 0" class="el-card el-card--flush">
        <view
          v-for="(item, index) in noticeFeedList"
          :key="item.id"
          class="feed-row"
          :class="{ bordered: index > 0 }"
          @tap="openNoticeDetail(item.id)"
        >
          <view class="feed-main">
            <view class="feed-title-row">
              <view v-if="!item.read" class="feed-unread-dot" />
              <StatusBadge :text="item.tagText" :tone="item.tagTone" />
              <text class="feed-title ellipsis-1">{{ item.title }}</text>
            </view>
            <text class="feed-sub ellipsis-1">{{ item.sub }}</text>
          </view>
          <text class="feed-time tabular">{{ item.time }}</text>
        </view>
      </view>

      <EmptyState
        v-else
        title="暂无最新消息"
        description="有新公告或站内信时会在此展示，下拉可随时刷新"
        glyph="✓"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'
import {
  getVisibleMenus,
  navigateToMenu,
  resolvePinnedMenus,
  type MenuItemConfig
} from '@/config/menus'
import { getRedisMonitor, getServerMonitor } from '@/api/monitor'
import { getOnlineUsers } from '@/api/online'
import { getMyNotices } from '@/api/notice'
import { useAppStore, useNoticeStore, useUserStore } from '@/stores'
import { hasPermission } from '@/utils/permission'
import {
  formatPercent,
  formatShortTime,
  getAvatarUrl,
  getGreeting,
  stripHtml,
  type ToneType
} from '@/utils/format'
import type { RedisMonitorVo, ServerMonitorVo, UserNoticeVo } from '@/types/api'

interface NoticeFeedItem {
  id: number
  read: boolean
  tagText: string
  tagTone: ToneType
  title: string
  sub: string
  time: string
}

const appStore = useAppStore()
const userStore = useUserStore()
const noticeStore = useNoticeStore()

const serverData = ref<ServerMonitorVo | null>(null)
const redisData = ref<RedisMonitorVo | null>(null)
const onlineTotal = ref<number | null>(null)
const recentNotices = ref<UserNoticeVo[]>([])
const lastSyncTime = ref('--:--')
const pinnedRevision = ref(0)
const dateTick = ref(0)

const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六']

const greeting = computed(() => {
  void dateTick.value
  return getGreeting()
})
const avatarUrl = computed(() => getAvatarUrl(userStore.user?.avatarName))
const userInitial = computed(() => (userStore.displayName || '管').slice(0, 1))
const todayLabel = computed(() => {
  void dateTick.value
  const now = new Date()
  return `${now.getMonth() + 1}月${now.getDate()}日 周${WEEK_DAYS[now.getDay()]}`
})

const showOpsPulse = computed(() => hasPermission(['monitor:list', 'cache:list', 'online:list']))

const cpuText = computed(() =>
  serverData.value?.cpu?.used !== undefined ? `${formatPercent(serverData.value.cpu.used)}%` : '--'
)
const memText = computed(() =>
  serverData.value?.memory?.usageRate !== undefined ? `${formatPercent(serverData.value.memory.usageRate)}%` : '--'
)
const redisHitText = computed(() =>
  redisData.value?.stats?.hitRate !== undefined ? `${formatPercent(redisData.value.stats.hitRate)}%` : '--'
)
const onlineCountText = computed(() => (onlineTotal.value !== null ? `${onlineTotal.value}人` : '--'))

const hasHealthWarning = computed(() => {
  const cpu = Number(serverData.value?.cpu?.used) || 0
  const mem = Number(serverData.value?.memory?.usageRate) || 0
  const disk = Number(serverData.value?.disk?.usageRate) || 0
  return cpu >= 80 || mem >= 85 || disk >= 85
})

const cpuToneClass = computed(() => {
  const val = Number(serverData.value?.cpu?.used) || 0
  if (val >= 85) return 'is-danger'
  if (val >= 75) return 'is-warn'
  return ''
})

const memToneClass = computed(() => {
  const val = Number(serverData.value?.memory?.usageRate) || 0
  if (val >= 85) return 'is-danger'
  if (val >= 75) return 'is-warn'
  return ''
})

const opsStatusFootText = computed(() => {
  const statusText = hasHealthWarning.value ? '负载偏高' : '运行正常'
  const day = serverData.value?.sys?.day
  if (!day) return `${statusText} · 点击查看服务详情`
  return `${statusText} · 已运行 ${day}`
})

const visibleMenus = computed<MenuItemConfig[]>(() => {
  // 依赖角色权限与用户名，切换账号或刷新权限后自动重算
  void userStore.permissions
  void userStore.roles
  void userStore.user?.username
  return getVisibleMenus()
})

const pinnedMenus = computed<MenuItemConfig[]>(() => {
  void pinnedRevision.value
  return resolvePinnedMenus(visibleMenus.value, userStore.user?.username)
})

const showAllAppsTile = computed(() => visibleMenus.value.length > pinnedMenus.value.length)

const quickGridColsClass = computed(() => {
  const total = pinnedMenus.value.length + (showAllAppsTile.value ? 1 : 0)
  if (total <= 2) return 'cols-2'
  if (total === 3) return 'cols-3'
  return 'cols-4'
})

const noticeFeedList = computed<NoticeFeedItem[]>(() =>
  recentNotices.value.slice(0, 4).map((n) => {
    const tone: ToneType = n.level === 'URGENT' ? 'red' : n.level === 'IMPORTANT' ? 'amber' : 'blue'
    const tag =
      n.level === 'URGENT'
        ? '紧急'
        : n.level === 'IMPORTANT'
          ? '重要'
          : n.type === 'ANNOUNCEMENT'
            ? '公告'
            : '通知'
    return {
      id: n.id,
      read: Boolean(n.read),
      tagText: tag,
      tagTone: tone,
      title: n.title,
      sub: stripHtml(n.content) || '点击查看消息详情',
      time: formatShortTime(n.publishTime)
    }
  })
)

function goTab(url: string) {
  uni.switchTab({ url })
}

function goOpsTab(tab: string) {
  appStore.setPendingOpsTab(tab)
  uni.switchTab({ url: '/pages/ops/index' })
}

function goAllApps() {
  uni.navigateTo({ url: '/pages/workbench/apps' })
}

function handleQuickTap(item: MenuItemConfig) {
  navigateToMenu(item)
}

function openNoticeDetail(id: number) {
  uni.navigateTo({ url: `/pages/messages/detail?id=${id}` })
}

async function loadDashboard() {
  const authed = await userStore.ensureAuth()
  if (!authed) return
  appStore.syncOpsTabVisibility()

  const tasks: Promise<unknown>[] = [
    noticeStore.refreshUnreadCount(),
    getMyNotices({ page: 1, size: 4 }, true).then((res) => {
      recentNotices.value = noticeStore.applyDemoReadState(res?.content || [])
    })
  ]

  if (hasPermission('monitor:list')) {
    tasks.push(
      getServerMonitor(true).then((res) => {
        serverData.value = res
      })
    )
  }
  if (hasPermission('cache:list')) {
    tasks.push(
      getRedisMonitor(true).then((res) => {
        redisData.value = res
      })
    )
  }
  if (hasPermission('online:list')) {
    tasks.push(
      getOnlineUsers({ page: 1, size: 1 }, true).then((res) => {
        onlineTotal.value = res?.totalElements ?? 0
      })
    )
  }

  await Promise.allSettled(tasks)
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  lastSyncTime.value = `${hh}:${mm}`
}

onShow(() => {
  appStore.applyTabBarTheme()
  pinnedRevision.value += 1
  dateTick.value += 1
  loadDashboard()
})

onPullDownRefresh(async () => {
  await loadDashboard()
  uni.stopPullDownRefresh()
})

watch(
  () => noticeStore.lastPushTick,
  () => {
    if (userStore.isLoggedIn) {
      getMyNotices({ page: 1, size: 4 }, true)
        .then((res) => {
          recentNotices.value = noticeStore.applyDemoReadState(res?.content || [])
        })
        .catch(() => {})
    }
  }
)
</script>

<style scoped lang="scss">
.workbench-page {
  padding-bottom: 32rpx;
}

.workbench-top {
  padding: calc(var(--status-bar-height) + 18rpx) 28rpx 20rpx;
  background-color: var(--el-bg-surface);
  border-bottom: 1px solid var(--el-divider-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.user-greet {
  flex: 1;
  min-width: 0;
  margin-right: 16rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.avatar-img,
.avatar-fallback {
  width: 74rpx;
  height: 74rpx;
  border-radius: 22rpx;
  flex-shrink: 0;
}

.avatar-fallback {
  background-color: #141c2b;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-initial {
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 700;
}

.greet-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.greet-title {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.greet-sub-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 6rpx;
  min-width: 0;
}

.dept-chip {
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  background-color: var(--el-bg-pill);
  color: var(--el-text-sub);
  font-size: 20rpx;
  font-weight: 600;
  line-height: 1.5;
  max-width: 196rpx;
}

.dept-chip.is-admin {
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
  flex-shrink: 0;
}

.greet-date {
  font-size: 21rpx;
  color: var(--el-text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.bell-btn {
  position: relative;
  width: 72rpx;
  height: 72rpx;
  border-radius: 20rpx;
  background-color: var(--el-bg-subtle);
  border: 1px solid var(--el-divider-color);
  display: flex;
  align-items: center;
  justify-content: center;
}

.bell-badge {
  position: absolute;
  top: -10rpx;
  right: -10rpx;
  min-width: 32rpx;
  height: 32rpx;
  padding: 0 8rpx;
  border-radius: 99rpx;
  background-color: #ef4444;
  color: #ffffff;
  font-size: 20rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.workbench-body {
  padding: 20rpx 28rpx 0;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.pulse-card {
  padding: 22rpx 24rpx 18rpx;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.pulse-status {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex: 1;
  min-width: 0;
}

.live-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background-color: #10b981;
  box-shadow: 0 0 0 5rpx rgba(16, 185, 129, 0.16);
  flex-shrink: 0;
}

.live-dot.warn {
  background-color: #f59e0b;
  box-shadow: 0 0 0 5rpx rgba(245, 158, 11, 0.22);
}

.pulse-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 4rpx 0 2rpx;
}

.pulse-cell {
  position: relative;
  padding: 2rpx 6rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}

.pulse-cell + .pulse-cell::before {
  content: '';
  position: absolute;
  left: 0;
  top: 14%;
  bottom: 14%;
  width: 1px;
  background-color: var(--el-divider-color);
}

.pulse-lbl {
  font-size: 21rpx;
  color: var(--el-text-sub);
}

.pulse-val {
  font-size: 31rpx;
  font-weight: 700;
  color: var(--el-text-main);
  line-height: 1.25;
}

.pulse-val.is-emerald {
  color: #059669;
}

.theme-dark .pulse-val.is-emerald {
  color: #34d399;
}

.pulse-val.is-warn {
  color: #d97706;
}

.pulse-val.is-danger {
  color: #dc2626;
}

.pulse-foot {
  padding-top: 14rpx;
  border-top: 1px solid var(--el-divider-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.pulse-meta {
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.pulse-meta-host {
  flex: 1;
  min-width: 0;
}

.pulse-meta-sync {
  flex-shrink: 0;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10rpx 4rpx 0;
}

.section-head.is-first {
  padding-top: 0;
}

.section-title {
  font-size: 29rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.section-link {
  font-size: 24rpx;
  color: var(--el-primary);
  font-weight: 500;
}

.quick-card {
  padding: 24rpx 14rpx;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 22rpx 10rpx;
}

.quick-grid.cols-3 {
  grid-template-columns: repeat(3, 1fr);
}

.quick-grid.cols-2 {
  grid-template-columns: repeat(2, 1fr);
}

.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.quick-item:active {
  opacity: 0.72;
}

.quick-icon {
  width: 84rpx;
  height: 84rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.quick-icon.is-more {
  background-color: var(--el-bg-subtle);
  border: 1.5px dashed var(--el-border-color);
}

.quick-name {
  font-size: 23rpx;
  font-weight: 500;
  color: var(--el-text-regular);
  white-space: nowrap;
}

.quick-name.is-more {
  color: var(--el-text-sub);
  font-weight: 600;
}

.feed-row {
  padding: 22rpx 26rpx;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}

.feed-row.bordered {
  border-top: 1px solid var(--el-divider-color);
}

.feed-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.feed-title-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.feed-unread-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background-color: #ef4444;
  flex-shrink: 0;
}

.feed-title {
  font-size: 27rpx;
  font-weight: 600;
  color: var(--el-text-main);
}

.feed-sub {
  font-size: 23rpx;
  color: var(--el-text-sub);
}

.feed-time {
  font-size: 21rpx;
  color: var(--el-text-muted);
  white-space: nowrap;
}
</style>
