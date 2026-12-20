<template>
  <view class="page-root detail-page" :class="appStore.themeClass">
    <view v-if="detail" class="el-card detail-card">
      <view class="detail-tags">
        <StatusBadge :text="levelLabel" :tone="levelTone" />
        <StatusBadge :text="detail.type === 'ANNOUNCEMENT' ? '系统公告' : '站内信'" tone="slate" />
        <StatusBadge :text="detail.targetType === 'ALL' ? '全员推送' : '定向接收'" tone="blue" />
      </view>

      <text class="detail-title">{{ detail.title }}</text>

      <view class="detail-meta tabular">
        <text>发布人：{{ detail.createBy || '系统' }}</text>
        <text>{{ detail.publishTime || '-' }}</text>
      </view>

      <view class="detail-divider" />

      <view class="detail-content">
        <rich-text v-if="isHtmlContent" :nodes="safeHtml" />
        <text v-else class="plain-text" selectable>{{ detail.content }}</text>
      </view>
    </view>

    <EmptyState
      v-else-if="!loading"
      title="消息不存在或已撤回"
      description="该条通知可能已被管理员撤回或无访问权限"
      action-text="返回消息列表"
      @action="goBack"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'
import { getMyNoticeDetail } from '@/api/notice'
import { useAppStore, useNoticeStore } from '@/stores'
import type { ToneType } from '@/utils/format'
import type { UserNoticeVo } from '@/types/api'

const appStore = useAppStore()
const noticeStore = useNoticeStore()

const detail = ref<UserNoticeVo | null>(null)
const loading = ref(true)

const levelLabel = computed(() => {
  if (detail.value?.level === 'URGENT') return '紧急'
  if (detail.value?.level === 'IMPORTANT') return '重要'
  return '普通'
})

const levelTone = computed<ToneType>(() => {
  if (detail.value?.level === 'URGENT') return 'red'
  if (detail.value?.level === 'IMPORTANT') return 'amber'
  return 'blue'
})

const isHtmlContent = computed(() => /<[a-z][\s\S]*>/i.test(detail.value?.content || ''))

/** 基础安全过滤：移除 script/iframe 及内联事件属性 */
const safeHtml = computed(() => {
  const raw = detail.value?.content || ''
  return raw
    .replace(/<(script|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
})

function goBack() {
  uni.navigateBack()
}

onLoad(async (query) => {
  const id = Number(query?.id)
  if (!id) {
    loading.value = false
    return
  }
  try {
    const res = await getMyNoticeDetail(id)
    detail.value = res ? { ...res, read: true } : null
    // 演示环境本地会话记录已读并同步角标
    noticeStore.markDemoRead(id)
    noticeStore.refreshUnreadCount()
  } finally {
    loading.value = false
  }
})
</script>

<style scoped lang="scss">
.detail-page {
  padding: 24rpx 28rpx 48rpx;
}

.detail-card {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 32rpx;
}

.detail-tags {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex-wrap: wrap;
}

.detail-title {
  font-size: 36rpx;
  font-weight: 700;
  color: var(--el-text-main);
  line-height: 1.4;
}

.detail-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 23rpx;
  color: var(--el-text-sub);
}

.detail-divider {
  height: 1px;
  background-color: var(--el-divider-color);
  margin: 6rpx 0;
}

.detail-content {
  font-size: 28rpx;
  line-height: 1.75;
  color: var(--el-text-regular);
  word-break: break-word;
}

.plain-text {
  white-space: pre-wrap;
}
</style>
