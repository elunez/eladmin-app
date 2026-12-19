<template>
  <view class="status-badge" :class="`tone-${tone}`">
    <text class="badge-text">{{ text }}</text>
  </view>
</template>

<script setup lang="ts">
import type { ToneType } from '@/utils/format'

withDefaults(
  defineProps<{
    text: string
    tone?: ToneType
  }>(),
  {
    tone: 'slate'
  }
)
</script>

<style scoped lang="scss">
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4rpx 14rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
}

.badge-text {
  font-size: 21rpx;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}

.tone-blue {
  background-color: var(--el-primary-soft);
  color: var(--el-primary);
}

.tone-green {
  background-color: var(--el-success-soft);
  color: var(--el-success);
}

.tone-teal {
  background-color: var(--el-teal-soft);
  color: var(--el-teal);
}

.tone-amber {
  background-color: var(--el-warning-soft);
  color: var(--el-warning);
}

.tone-red {
  background-color: var(--el-danger-soft);
  color: var(--el-danger);
}

.tone-slate {
  background-color: var(--el-bg-pill);
  color: var(--el-text-sub);
}
</style>
