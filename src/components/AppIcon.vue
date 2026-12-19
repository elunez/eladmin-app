<template>
  <image
    class="app-icon"
    :src="src"
    mode="aspectFit"
    :style="{ width: `${size}rpx`, height: `${size}rpx` }"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getIconDataUri, type IconName } from '@/utils/icons'

const props = withDefaults(
  defineProps<{
    name: IconName
    color?: string
    size?: number
    strokeWidth?: number
  }>(),
  {
    color: '#64748b',
    size: 36,
    strokeWidth: 1.9
  }
)

const src = computed(() => getIconDataUri(props.name, props.color, props.strokeWidth))
</script>

<style scoped lang="scss">
.app-icon {
  display: block;
  flex-shrink: 0;
}
</style>
