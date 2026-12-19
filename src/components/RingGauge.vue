<template>
  <view class="ring-outer" :style="outerStyle">
    <view class="ring-inner" :style="innerStyle">
      <text v-if="showLabel" class="ring-label tabular">{{ Math.round(clamped) }}%</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '@/stores/app'

const props = withDefaults(
  defineProps<{
    percent?: number
    color?: string
    size?: number
    thickness?: number
    showLabel?: boolean
  }>(),
  {
    percent: 0,
    color: '#1677ff',
    size: 88,
    thickness: 10,
    showLabel: false
  }
)

const appStore = useAppStore()

const clamped = computed(() => Math.max(0, Math.min(100, Number(props.percent) || 0)))

const outerStyle = computed(() => {
  const track = appStore.isDark ? '#243147' : '#e8edf4'
  const deg = (clamped.value / 100) * 360
  return {
    width: `${props.size}rpx`,
    height: `${props.size}rpx`,
    background: `conic-gradient(${props.color} ${deg}deg, ${track} 0deg)`
  }
})

const innerStyle = computed(() => {
  const innerSize = Math.max(24, props.size - props.thickness * 2)
  return {
    width: `${innerSize}rpx`,
    height: `${innerSize}rpx`
  }
})
</script>

<style scoped lang="scss">
.ring-outer {
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ring-inner {
  border-radius: 50%;
  background-color: var(--el-bg-surface);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ring-label {
  font-size: 20rpx;
  font-weight: 700;
  color: var(--el-text-main);
}
</style>
