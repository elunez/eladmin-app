<template>
  <view class="page-root audit-page" :class="appStore.themeClass">
    <view class="seg-bar">
      <view class="seg-item" :class="{ active: activeTab === 'op' }" @tap="switchTab('op')">
        <text>操作日志</text>
      </view>
      <view class="seg-item" :class="{ active: activeTab === 'login' }" @tap="switchTab('login')">
        <text>登录记录</text>
      </view>
    </view>

    <!-- 搜索栏 -->
    <view class="el-search-bar audit-search-bar">
      <AppIcon name="search" :color="appStore.isDark ? '#64748b' : '#94a3b8'" :size="30" />
      <input
        v-model="keyword"
        class="el-search-input"
        :placeholder="searchPlaceholder"
        placeholder-style="color: #94a3b8"
        confirm-type="search"
        @confirm="handleSearch"
      />
      <view v-if="keyword" class="search-clear" @tap="clearSearch">
        <AppIcon name="close" :color="appStore.isDark ? '#94a3b8' : '#64748b'" :size="24" />
      </view>
      <text class="search-action" @tap="handleSearch">搜索</text>
    </view>

    <!-- 登录状态筛选（仅登录记录页展示） -->
    <view v-if="activeTab === 'login'" class="status-filter-row">
      <view
        v-for="opt in loginStatusOptions"
        :key="opt.key"
        class="status-chip"
        :class="{ active: loginStatusFilter === opt.key }"
        @tap="switchLoginStatus(opt.key)"
      >
        <text>{{ opt.label }}</text>
      </view>
    </view>

    <!-- 个人操作日志 -->
    <view v-if="activeTab === 'op'" class="list-wrap">
      <view v-for="item in opList" :key="item.id" class="el-card log-card">
        <view class="log-head">
          <text class="log-title ellipsis-1">{{ item.description || '系统操作' }}</text>
          <StatusBadge
            :text="`${item.time || 0}ms`"
            :tone="(item.time || 0) > 1000 ? 'red' : (item.time || 0) > 300 ? 'amber' : 'blue'"
          />
        </view>
        <view class="log-meta tabular">
          <text class="mono">{{ item.requestIp || '-' }} · {{ item.address || '-' }}</text>
          <text>{{ formatShortTime(item.createTime) }}</text>
        </view>
        <text class="log-sub ellipsis-1">{{ item.browser || '-' }}</text>
      </view>

      <EmptyState
        v-if="!loading && opList.length === 0"
        :title="trimmedKeyword ? '未找到匹配的操作日志' : '暂无个人操作记录'"
        :description="trimmedKeyword ? '尝试更换关键词或清空搜索条件' : '您近期未产生可审计的操作日志'"
        :action-text="trimmedKeyword ? '清空搜索' : ''"
        @action="clearSearch"
      />
    </view>

    <!-- 个人登录日志 -->
    <view v-else class="list-wrap">
      <view v-for="item in displayLoginList" :key="item.id" class="el-card log-card">
        <view class="log-head">
          <view class="login-status-wrap">
            <StatusBadge :text="item.status ? '成功' : '失败'" :tone="item.status ? 'green' : 'red'" />
            <text class="log-title ellipsis-1">{{ item.msg || (item.status ? '登录成功' : '登录失败') }}</text>
          </view>
          <text class="log-time tabular">{{ formatShortTime(item.createTime) }}</text>
        </view>
        <view class="log-meta tabular">
          <text class="mono">{{ item.requestIp || '-' }} · {{ item.address || '-' }}</text>
          <text>{{ item.os || '-' }}</text>
        </view>
        <text class="log-sub ellipsis-1">{{ item.browser || '-' }}</text>
      </view>

      <EmptyState
        v-if="!loading && displayLoginList.length === 0"
        :title="trimmedKeyword || loginStatusFilter !== 'all' ? '未找到匹配的登录记录' : '暂无登录记录'"
        :description="
          trimmedKeyword || loginStatusFilter !== 'all'
            ? '尝试调整关键词或切换登录状态筛选'
            : '后续登录行为与异地尝试会在此按时间倒序展示'
        "
        :action-text="trimmedKeyword ? '清空搜索' : ''"
        @action="clearSearch"
      />
    </view>

    <view v-if="currentListLength > 0" class="more-tip">
      <text>{{ loading ? '加载中...' : hasMore ? '上拉加载更多' : '已显示全部记录' }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'
import { getUserLoginLogs, getUserLogs } from '@/api/log'
import { useAppStore } from '@/stores'
import { formatShortTime } from '@/utils/format'
import type { SysLog, SysLoginLog } from '@/types/api'

type LoginStatusFilter = 'all' | 'success' | 'fail'

const appStore = useAppStore()
const activeTab = ref<'op' | 'login'>('op')
const keyword = ref('')
const loginStatusFilter = ref<LoginStatusFilter>('all')

const loginStatusOptions: Array<{ key: LoginStatusFilter; label: string }> = [
  { key: 'all', label: '全部记录' },
  { key: 'success', label: '登录成功' },
  { key: 'fail', label: '登录失败' }
]

const opList = ref<SysLog[]>([])
const loginList = ref<SysLoginLog[]>([])
const page = ref(1)
const size = 15
const total = ref(0)
const loading = ref(false)

const trimmedKeyword = computed(() => keyword.value.trim())

const searchPlaceholder = computed(() =>
  activeTab.value === 'op' ? '搜索操作描述、归属地或方法名' : '搜索归属地、IP、终端或登录结果'
)

/**
 * 后端 /api/login-logs/user 若暂未开放 blurry 条件，
 * 在传参的同时对已加载记录执行本地关键词匹配，确保当前端立即可搜
 */
const displayLoginList = computed(() => {
  const kw = trimmedKeyword.value.toLowerCase()
  if (!kw) return loginList.value
  return loginList.value.filter((item) => {
    const fields = [item.msg, item.address, item.requestIp, item.browser, item.os]
    return fields.some((val) => (val || '').toLowerCase().includes(kw))
  })
})

const currentListLength = computed(() =>
  activeTab.value === 'op' ? opList.value.length : displayLoginList.value.length
)
const loadedRawLength = computed(() =>
  activeTab.value === 'op' ? opList.value.length : loginList.value.length
)
const hasMore = computed(() => loadedRawLength.value < total.value)

async function loadRecords(reset = true) {
  if (loading.value) return
  if (reset) page.value = 1
  loading.value = true
  try {
    const blurry = trimmedKeyword.value || undefined
    if (activeTab.value === 'op') {
      const res = await getUserLogs({ blurry, page: page.value, size })
      const rows = res?.content || []
      opList.value = reset ? rows : [...opList.value, ...rows]
      total.value = res?.totalElements ?? opList.value.length
    } else {
      const status =
        loginStatusFilter.value === 'success'
          ? true
          : loginStatusFilter.value === 'fail'
            ? false
            : undefined
      const res = await getUserLoginLogs({ blurry, status, page: page.value, size })
      const rows = res?.content || []
      loginList.value = reset ? rows : [...loginList.value, ...rows]
      total.value = res?.totalElements ?? loginList.value.length
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  loadRecords(true)
}

function clearSearch() {
  if (!keyword.value) return
  keyword.value = ''
  loadRecords(true)
}

function switchLoginStatus(key: LoginStatusFilter) {
  if (loginStatusFilter.value === key) return
  loginStatusFilter.value = key
  loadRecords(true)
}

function switchTab(tab: 'op' | 'login') {
  if (activeTab.value === tab) return
  activeTab.value = tab
  loadRecords(true)
}

onLoad((query) => {
  if (query?.tab === 'login') activeTab.value = 'login'
  loadRecords(true)
})

onPullDownRefresh(async () => {
  await loadRecords(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (hasMore.value && !loading.value) {
    page.value += 1
    loadRecords(false)
  }
})
</script>

<style scoped lang="scss">
.audit-page {
  padding: 20rpx 28rpx 40rpx;
}

.seg-bar {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12rpx;
  padding: 8rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  border-radius: 22rpx;
  margin-bottom: 16rpx;
}

.audit-search-bar {
  margin-bottom: 18rpx;
}

.search-clear {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background-color: var(--el-bg-pill);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.search-action {
  font-size: 25rpx;
  font-weight: 600;
  color: var(--el-primary);
  padding: 8rpx 6rpx;
  flex-shrink: 0;
}

.status-filter-row {
  display: flex;
  gap: 12rpx;
  margin-bottom: 18rpx;
}

.status-chip {
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  font-size: 23rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.status-chip.active {
  background-color: var(--el-primary);
  border-color: var(--el-primary);
  color: #ffffff;
}

.seg-item {
  height: 68rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.seg-item.active {
  background-color: var(--el-primary);
  color: #ffffff;
}

.list-wrap {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.log-card {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.log-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.login-status-wrap {
  display: flex;
  align-items: center;
  gap: 10rpx;
  flex: 1;
  min-width: 0;
}

.log-title {
  font-size: 27rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.log-time {
  font-size: 21rpx;
  color: var(--el-text-muted);
  white-space: nowrap;
}

.log-meta {
  display: flex;
  justify-content: space-between;
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.log-sub {
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.more-tip {
  text-align: center;
  padding: 20rpx 0;
  font-size: 23rpx;
  color: var(--el-text-muted);
}
</style>
