<template>
  <view class="page-root job-logs-page" :class="appStore.themeClass">
    <view class="filter-row">
      <view
        v-for="tab in filterTabs"
        :key="tab.key"
        class="filter-pill"
        :class="{ active: statusFilter === tab.key }"
        @tap="switchFilter(tab.key)"
      >
        <text>{{ tab.label }}</text>
      </view>
    </view>

    <view v-if="list.length > 0" class="log-stack">
      <view v-for="item in list" :key="item.id" class="el-card log-card">
        <view class="log-head">
          <view class="head-left">
            <StatusBadge :text="item.isSuccess ? '成功' : '失败'" :tone="item.isSuccess ? 'green' : 'red'" />
            <text class="job-title ellipsis-1">{{ item.jobName }}</text>
          </view>
          <StatusBadge :text="`${item.time || 0}ms`" tone="slate" />
        </view>
        <text class="job-sig mono ellipsis-1">{{ item.beanName }}.{{ item.methodName }}() · {{ item.cronExpression }}</text>
        <text class="log-time tabular">执行时间：{{ item.createTime || '-' }}</text>
        <view v-if="!item.isSuccess && item.exceptionDetail" class="err-box">
          <text class="err-txt mono" selectable>{{ item.exceptionDetail }}</text>
        </view>
      </view>

      <view class="more-tip">
        <text>{{ loading ? '加载中...' : hasMore ? '上拉加载更多' : '已加载全部执行记录' }}</text>
      </view>
    </view>

    <EmptyState
      v-else-if="!loading"
      title="暂无任务执行记录"
      description="触发定时任务执行后，历史耗时与报错详情会记录于此"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import { getJobLogs } from '@/api/job'
import { useAppStore } from '@/stores'
import type { QuartzLog } from '@/types/api'

const appStore = useAppStore()
const jobNameFilter = ref('')
const statusFilter = ref<'all' | 'success' | 'fail'>('all')
const list = ref<QuartzLog[]>([])
const page = ref(1)
const total = ref(0)
const loading = ref(false)

const filterTabs: Array<{ key: 'all' | 'success' | 'fail'; label: string }> = [
  { key: 'all', label: '全部记录' },
  { key: 'success', label: '执行成功' },
  { key: 'fail', label: '执行失败' }
]

const hasMore = computed(() => list.value.length < total.value)

async function loadData(reset = true) {
  if (loading.value) return
  if (reset) page.value = 1
  loading.value = true
  try {
    const isSuccess =
      statusFilter.value === 'success' ? true : statusFilter.value === 'fail' ? false : undefined
    const res = await getJobLogs({
      jobName: jobNameFilter.value || undefined,
      isSuccess,
      page: page.value,
      size: 15
    })
    const rows = res?.content || []
    list.value = reset ? rows : [...list.value, ...rows]
    total.value = res?.totalElements ?? list.value.length
  } finally {
    loading.value = false
  }
}

function switchFilter(key: 'all' | 'success' | 'fail') {
  if (statusFilter.value === key) return
  statusFilter.value = key
  loadData(true)
}

onLoad((query) => {
  if (query?.jobName) {
    jobNameFilter.value = decodeURIComponent(query.jobName)
    uni.setNavigationBarTitle({ title: `${jobNameFilter.value} · 日志` })
  }
  loadData(true)
})

onPullDownRefresh(async () => {
  await loadData(true)
  uni.stopPullDownRefresh()
})

onReachBottom(() => {
  if (hasMore.value && !loading.value) {
    page.value += 1
    loadData(false)
  }
})
</script>

<style scoped lang="scss">
.job-logs-page {
  padding: 20rpx 26rpx 40rpx;
}

.filter-row {
  display: flex;
  gap: 12rpx;
  margin-bottom: 18rpx;
}

.filter-pill {
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  background-color: var(--el-bg-surface);
  border: 1px solid var(--el-border-color);
  font-size: 24rpx;
  font-weight: 600;
  color: var(--el-text-sub);
}

.filter-pill.active {
  background-color: var(--el-primary);
  border-color: var(--el-primary);
  color: #ffffff;
}

.log-stack {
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

.head-left {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
  flex: 1;
}

.job-title {
  font-size: 27rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.job-sig {
  font-size: 21rpx;
  color: var(--el-text-sub);
}

.log-time {
  font-size: 21rpx;
  color: var(--el-text-muted);
}

.err-box {
  margin-top: 6rpx;
  padding: 14rpx 16rpx;
  border-radius: 14rpx;
  background-color: #141c2b;
  max-height: 220rpx;
  overflow-y: auto;
}

.err-txt {
  font-size: 20rpx;
  color: #fca5a5;
  word-break: break-all;
}

.more-tip {
  text-align: center;
  padding: 18rpx 0;
  font-size: 23rpx;
  color: var(--el-text-muted);
}
</style>
