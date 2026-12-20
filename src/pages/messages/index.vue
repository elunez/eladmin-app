<template>
  <view class="page-root messages-page" :class="appStore.themeClass">
    <view class="safe-top-header">
      <view class="nav-bar-inner">
        <text class="nav-title">消息中心</text>
        <text
          class="mark-all-btn"
          :class="{ disabled: noticeStore.unreadCount <= 0 }"
          @tap="handleMarkAll"
        >
          全部已读
        </text>
      </view>
    </view>

    <view class="msg-body">
      <!-- 分段筛选 -->
      <view class="filter-row">
        <view
          v-for="tab in filterTabs"
          :key="tab.key"
          class="filter-chip"
          :class="{ active: activeFilter === tab.key }"
          @tap="switchFilter(tab.key)"
        >
          <text>{{ tab.label }}</text>
        </view>
      </view>

      <!-- 消息列表 -->
      <view v-if="list.length > 0" class="msg-list">
        <view
          v-for="item in list"
          :key="item.id"
          class="el-card msg-card"
          :class="{ 'is-read': item.read }"
          @tap="openDetail(item)"
        >
          <view class="msg-head">
            <view v-if="!item.read" class="unread-dot" />
            <StatusBadge :text="levelText(item)" :tone="levelTone(item)" />
            <text class="msg-title ellipsis-1">{{ item.title }}</text>
          </view>
          <text class="msg-preview ellipsis-2">{{ stripHtml(item.content) || '点击查看正文内容' }}</text>
          <view class="msg-foot">
            <text class="msg-meta">{{ item.type === 'ANNOUNCEMENT' ? '系统公告' : '站内信' }} · {{ item.createBy || '系统' }}</text>
            <text class="msg-meta tabular">{{ formatShortTime(item.publishTime) }}</text>
          </view>
        </view>

        <view class="load-more-tip">
          <text>{{ loading ? '加载中...' : hasMore ? '上拉加载更多' : '已加载全部消息' }}</text>
        </view>
      </view>

      <EmptyState
        v-else-if="!loading"
        :title="activeFilter === 'unread' ? '全部消息已读' : '暂无通知消息'"
        description="管理员发布新公告或站内信后将展示在此"
        glyph="✓"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onPullDownRefresh, onReachBottom, onShow } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import { getMyNotices } from '@/api/notice'
import { useAppStore, useNoticeStore, useUserStore } from '@/stores'
import { formatShortTime, stripHtml, type ToneType } from '@/utils/format'
import type { UserNoticeVo } from '@/types/api'

type FilterKey = 'all' | 'unread' | 'ANNOUNCEMENT' | 'NOTICE'

const appStore = useAppStore()
const userStore = useUserStore()
const noticeStore = useNoticeStore()

const activeFilter = ref<FilterKey>('all')
const list = ref<UserNoticeVo[]>([])
const page = ref(1)
const pageSize = 15
const total = ref(0)
const loading = ref(false)

const hasMore = computed(() => list.value.length < total.value)

const filterTabs = computed(() => [
  { key: 'all' as FilterKey, label: '全部' },
  {
    key: 'unread' as FilterKey,
    label: noticeStore.unreadCount > 0 ? `未读 (${noticeStore.unreadDisplay})` : '未读'
  },
  { key: 'ANNOUNCEMENT' as FilterKey, label: '系统公告' },
  { key: 'NOTICE' as FilterKey, label: '站内信' }
])

function levelText(item: UserNoticeVo): string {
  if (item.level === 'URGENT') return '紧急'
  if (item.level === 'IMPORTANT') return '重要'
  return item.read ? '已读' : '普通'
}

function levelTone(item: UserNoticeVo): ToneType {
  if (item.level === 'URGENT') return 'red'
  if (item.level === 'IMPORTANT') return 'amber'
  return item.read ? 'slate' : 'blue'
}

async function fetchList(reset = true) {
  if (loading.value) return
  if (reset) {
    page.value = 1
  }
  loading.value = true
  try {
    const params: { page: number; size: number; read?: boolean; type?: string } = {
      page: page.value,
      size: pageSize
    }
    if (activeFilter.value === 'unread') {
      params.read = false
    } else if (activeFilter.value === 'ANNOUNCEMENT' || activeFilter.value === 'NOTICE') {
      params.type = activeFilter.value
    }
    const res = await getMyNotices(params)
    const mapped = noticeStore.applyDemoReadState(res?.content || [])
    if (activeFilter.value === 'unread') {
      const unreadRows = mapped.filter((item) => item && !item.read)
      list.value = reset ? unreadRows : [...list.value, ...unreadRows]
      const rawTotal = Number(res?.totalElements) || 0
      total.value = noticeStore.demoAllRead
        ? 0
        : Math.max(0, rawTotal - noticeStore.demoReadIds.length)
    } else {
      list.value = reset ? mapped : [...list.value, ...mapped]
      total.value = res?.totalElements ?? list.value.length
    }
  } finally {
    loading.value = false
  }
}

function switchFilter(key: FilterKey) {
  if (activeFilter.value === key) return
  activeFilter.value = key
  fetchList(true)
}

function openDetail(item: UserNoticeVo) {
  uni.navigateTo({ url: `/pages/messages/detail?id=${item.id}` })
}

async function handleMarkAll() {
  if (noticeStore.unreadCount <= 0) return
  try {
    await noticeStore.markAllRead()
    uni.showToast({ title: '已全部标为已读', icon: 'none' })
    fetchList(true)
  } catch {
    // 错误已由统一请求层提示
  }
}

onShow(async () => {
  appStore.applyTabBarTheme()
  const ok = await userStore.ensureAuth()
  if (!ok) return
  appStore.syncOpsTabVisibility()
  noticeStore.refreshUnreadCount()
  fetchList(true)
})

onPullDownRefresh(async () => {
  await Promise.allSettled([noticeStore.refreshUnreadCount(), fetchList(true)])
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (hasMore.value && !loading.value) {
    page.value += 1
    fetchList(false)
  }
})

watch(
  () => noticeStore.lastPushTick,
  () => {
    if (userStore.isLoggedIn) {
      fetchList(true)
    }
  }
)
</script>

<style scoped lang="scss">
.messages-page {
  padding-bottom: 40rpx;
}

.mark-all-btn {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--el-primary);
}

.mark-all-btn.disabled {
  color: var(--el-text-muted);
}

.msg-body {
  padding: 20rpx 28rpx 0;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.filter-chip {
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  font-size: 24rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.filter-chip.active {
  background-color: var(--el-primary);
  border-color: var(--el-primary);
  color: #ffffff;
}

.msg-list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.msg-card {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.msg-card.is-read {
  opacity: 0.78;
}

.msg-head {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.unread-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background-color: #ef4444;
  flex-shrink: 0;
}

.msg-title {
  flex: 1;
  font-size: 28rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.msg-preview {
  font-size: 24rpx;
  color: var(--el-text-sub);
  line-height: 1.55;
}

.msg-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 8rpx;
  border-top: 1px solid var(--el-divider-color);
}

.msg-meta {
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.load-more-tip {
  text-align: center;
  padding: 16rpx 0 24rpx;
  font-size: 23rpx;
  color: var(--el-text-muted);
}

.fab-btn {
  position: fixed;
  right: 34rpx;
  bottom: calc(140rpx + env(safe-area-inset-bottom));
  width: 96rpx;
  height: 96rpx;
  border-radius: 30rpx;
  background-color: var(--el-primary);
  box-shadow: 0 14rpx 32rpx rgba(22, 119, 255, 0.36);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.fab-plus {
  color: #ffffff;
  font-size: 48rpx;
  font-weight: 400;
  line-height: 1;
}

.sheet-heading {
  font-size: 32rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.pub-field {
  margin-bottom: 20rpx;
}

.pub-field.is-last {
  margin-bottom: 4rpx;
}

.pub-label {
  display: block;
  font-size: 24rpx;
  font-weight: 600;
  color: var(--el-text-regular);
  margin-bottom: 10rpx;
}

.pub-input {
  height: 82rpx;
  padding: 0 22rpx;
  border-radius: 18rpx;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-subtle);
  font-size: 27rpx;
  color: var(--el-text-main);
}

.level-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14rpx;
}

.level-btn {
  height: 70rpx;
  border-radius: 16rpx;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.level-btn.active {
  border-color: var(--el-primary);
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
}

.pub-textarea {
  width: 100%;
  height: 176rpx;
  padding: 18rpx 22rpx;
  border-radius: 18rpx;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-subtle);
  font-size: 27rpx;
  color: var(--el-text-main);
  box-sizing: border-box;
}

.pub-actions {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 16rpx;
  margin-top: 22rpx;
  flex-shrink: 0;
}

.pub-btn {
  height: 82rpx;
  font-size: 27rpx;
}
</style>
