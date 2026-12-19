<template>
  <view class="empty-card el-card">
    <view class="empty-icon-wrap">
      <text class="empty-glyph">{{ glyph }}</text>
    </view>
    <text class="empty-title">{{ title }}</text>
    <text v-if="description" class="empty-desc">{{ description }}</text>
    <button v-if="actionText" class="el-btn-primary empty-btn" @tap="$emit('action')">
      {{ actionText }}
    </button>
  </view>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    actionText?: string
    glyph?: string
  }>(),
  {
    description: '',
    actionText: '',
    glyph: '○'
  }
)

defineEmits<{
  (e: 'action'): void
}>()
</script>

<style scoped lang="scss">
.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64rpx 36rpx;
  text-align: center;
}

.empty-icon-wrap {
  width: 96rpx;
  height: 96rpx;
  border-radius: 28rpx;
  background-color: var(--el-bg-pill);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 22rpx;
}

.empty-glyph {
  font-size: 40rpx;
  color: var(--el-text-muted);
}

.empty-title {
  font-size: 30rpx;
  font-weight: 700;
  color: var(--el-text-main);
}

.empty-desc {
  font-size: 24rpx;
  color: var(--el-text-sub);
  margin-top: 10rpx;
  line-height: 1.6;
}

.empty-btn {
  margin-top: 28rpx;
  height: 76rpx;
  padding: 0 40rpx;
  font-size: 26rpx;
}
</style>
