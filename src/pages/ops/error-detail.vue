<template>
  <view class="page-root detail-page" :class="appStore.themeClass">
    <!-- 顶部红边异常摘要卡 -->
    <view class="el-card alert-summary">
      <view class="summary-head">
        <view class="summary-left">
          <StatusBadge text="ERROR" tone="red" />
          <text class="summary-title">{{ logItem?.description || '系统异常日志' }}</text>
        </view>
        <StatusBadge :text="`${logItem?.time || 0} ms`" tone="amber" />
      </view>
      <text class="summary-sub tabular">
        发生时间：{{ logItem?.createTime || '-' }} · 日志 ID #{{ logId }}
      </text>
    </view>

    <!-- 结构化元信息 -->
    <view class="el-card el-card--flush">
      <view class="kv-row">
        <text class="kv-label">操作用户</text>
        <text class="kv-val">{{ logItem?.username || '匿名' }}</text>
      </view>
      <view class="kv-row kv-row--stack bordered">
        <text class="kv-label">接口方法</text>
        <text class="kv-val kv-val--wrap mono" selectable>{{ logItem?.method || '-' }}</text>
      </view>
      <view class="kv-row bordered">
        <text class="kv-label">来源 IP</text>
        <text class="kv-val mono">{{ logItem?.requestIp || '-' }} ({{ logItem?.address || '-' }})</text>
      </view>
      <view class="kv-row bordered">
        <text class="kv-label">客户端</text>
        <text class="kv-val ellipsis-1">{{ logItem?.browser || '-' }}</text>
      </view>
    </view>

    <!-- 请求参数 -->
    <view class="el-card">
      <text class="block-title">请求参数</text>
      <view class="params-box">
        <text class="params-code mono" selectable>{{ logItem?.params || '{}' }}</text>
      </view>
    </view>

    <!-- 暗色曜石等宽堆栈终端（横向滚动不断词） -->
    <view class="stack-terminal">
      <view class="terminal-head">
        <text class="terminal-title">异常堆栈信息</text>
        <view class="terminal-actions">
          <text class="scroll-hint">横向滚动</text>
          <view class="copy-stack-btn" @tap="copyStack">
            <AppIcon name="copy" color="#60a5fa" :size="24" />
            <text>复制堆栈</text>
          </view>
        </view>
      </view>
      <scroll-view scroll-x scroll-y class="terminal-scroll">
        <view class="terminal-inner">
          <text class="terminal-code mono" selectable>{{ stackText }}</text>
        </view>
      </scroll-view>
    </view>

    <button class="el-btn-primary share-btn" @tap="copySummaryForDev">
      复制异常摘要发给研发排查
    </button>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import { getErrorDetail } from '@/api/log'
import { useAppStore } from '@/stores'
import { copyText } from '@/utils/format'
import type { SysLog } from '@/types/api'

const appStore = useAppStore()
const logId = ref(0)
const logItem = ref<SysLog | null>(null)
const exceptionDetail = ref('')
const loading = ref(true)

const stackText = computed(() => {
  if (loading.value) return '正在拉取完整异常堆栈...'
  return exceptionDetail.value || '暂无堆栈明细（演示环境可能已隐藏详细堆栈）'
})

function copyStack() {
  copyText(stackText.value, '完整异常堆栈已复制')
}

function copySummaryForDev() {
  const lines = [
    `[ELADMIN 异常告警] #${logId.value}`,
    `描述：${logItem.value?.description || '-'}`,
    `时间：${logItem.value?.createTime || '-'} (${logItem.value?.time || 0}ms)`,
    `用户：${logItem.value?.username || '匿名'} · IP: ${logItem.value?.requestIp || '-'}`,
    `方法：${logItem.value?.method || '-'}`,
    `参数：${logItem.value?.params || '{}'}`,
    `摘要：${stackText.value.slice(0, 600)}`
  ]
  copyText(lines.join('\n'), '异常摘要已复制，可直接发送研发群')
}

onLoad(async (query) => {
  const id = Number(query?.id)
  logId.value = id
  const cached = uni.getStorageSync('eladmin_tmp_error_log') as SysLog | undefined
  if (cached && cached.id === id) {
    logItem.value = cached
  }
  if (!id) {
    loading.value = false
    return
  }
  try {
    const res = await getErrorDetail(id)
    exceptionDetail.value = res?.exception || ''
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.detail-page {
  padding: 20rpx 26rpx 48rpx;
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.alert-summary {
  border-left: 7rpx solid var(--el-danger);
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.summary-left {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex: 1;
  min-width: 0;
}

.summary-title {
  font-size: 29rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.summary-sub {
  font-size: 22rpx;
  color: var(--el-text-sub);
}

.kv-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  padding: 20rpx 26rpx;
  font-size: 24rpx;
}

.kv-row.bordered {
  border-top: 1px solid var(--el-divider-color);
}

.kv-row--stack {
  align-items: flex-start;
}

.kv-label {
  color: var(--el-text-sub);
  flex-shrink: 0;
}

.kv-val {
  color: var(--el-text-main);
  font-weight: 600;
  text-align: right;
}

.kv-val--wrap {
  word-break: break-all;
  line-height: 1.5;
  flex: 1;
}

.block-title {
  display: block;
  font-size: 25rpx;
  font-weight: 700;
  color: var(--el-text-main);
  margin-bottom: 14rpx;
}

.params-box {
  background-color: var(--el-bg-subtle);
  border: 1px solid var(--el-border-color);
  border-radius: 16rpx;
  padding: 18rpx 20rpx;
  width: 100%;
  max-height: 240rpx;
  overflow-y: auto;
  box-sizing: border-box;
}

.params-code {
  font-size: 22rpx;
  line-height: 1.6;
  color: var(--el-text-regular);
  white-space: pre-wrap;
  word-break: break-all;
}

.stack-terminal {
  background-color: #141c2b;
  border: 1px solid #24324a;
  border-radius: 26rpx;
  padding: 22rpx 24rpx;
  color: #e2e8f0;
}

.terminal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.terminal-title {
  font-size: 24rpx;
  font-weight: 600;
  color: #cbd5e1;
}

.terminal-actions {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.scroll-hint {
  font-size: 20rpx;
  color: #94a3b8;
  background-color: rgba(255, 255, 255, 0.08);
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.copy-stack-btn {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: #60a5fa;
}

.terminal-scroll {
  width: 100%;
  max-height: 468rpx;
  white-space: nowrap;
}

.terminal-inner {
  display: inline-block;
  padding: 0 24rpx 18rpx 0;
}

.terminal-code {
  font-size: 22rpx;
  line-height: 36rpx;
  color: #e2e8f0;
  white-space: pre;
}

.share-btn {
  margin-top: 6rpx;
}
</style>
