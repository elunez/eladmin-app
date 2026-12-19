<template>
  <view class="trend-wrap">
    <canvas
      :canvas-id="canvasId"
      :id="canvasId"
      class="trend-canvas"
      :style="{ height: `${height}px` }"
    />
  </view>
</template>

<script setup lang="ts">
import { getCurrentInstance, nextTick, onMounted, watch } from 'vue'
import { useAppStore } from '@/stores/app'

export interface TrendSeries {
  name: string
  color: string
  dashed?: boolean
  fill?: boolean
  data: number[]
}

const props = withDefaults(
  defineProps<{
    canvasId: string
    labels: string[]
    series: TrendSeries[]
    maxVal?: number
    unit?: string
    height?: number
  }>(),
  {
    maxVal: 100,
    unit: '%',
    height: 150
  }
)

const instance = getCurrentInstance()
const appStore = useAppStore()
let canvasWidth = 310

/** 将 #RGB / #RRGGBB 转为跨端 Canvas 通用的 rgba()，避免 uni-app 拒绝 8 位 hex 回退成纯黑 */
function hexToRgba(color: string, alpha: number): string {
  const raw = (color || '').trim()
  const hex = raw.startsWith('#') ? raw.slice(1) : ''
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16)
    const g = parseInt(hex[1] + hex[1], 16)
    const b = parseInt(hex[2] + hex[2], 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  return `rgba(22, 119, 255, ${alpha})`
}

function drawChart() {
  if (!instance) return
  const ctx = uni.createCanvasContext(props.canvasId, instance)
  const w = canvasWidth
  const h = props.height
  const padLeft = 34
  const padRight = 10
  const padTop = 12
  const padBottom = 22
  const plotW = Math.max(40, w - padLeft - padRight)
  const plotH = Math.max(40, h - padTop - padBottom)

  const dark = appStore.isDark
  const gridColor = dark ? '#243147' : '#e5eaf0'
  const textColor = dark ? '#64748b' : '#94a3b8'

  ctx.clearRect(0, 0, w, h)

  // 计算纵轴上限
  let maxY = props.maxVal
  if (maxY <= 0) {
    let peak = 10
    props.series.forEach((s) => {
      s.data.forEach((v) => {
        if (v > peak) peak = v
      })
    })
    maxY = Math.ceil(peak * 1.2)
  }

  // 绘制 4 条水平参考线与刻度
  const steps = 3
  ctx.setFontSize(10)
  ctx.setFillStyle(textColor)
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps
    const y = padTop + plotH * ratio
    const val = Math.round(maxY * (1 - ratio))
    ctx.beginPath()
    ctx.setStrokeStyle(gridColor)
    ctx.setLineWidth(1)
    if (i < steps && ctx.setLineDash) {
      ctx.setLineDash([3, 3], 0)
    } else if (ctx.setLineDash) {
      ctx.setLineDash([], 0)
    }
    ctx.moveTo(padLeft, y)
    ctx.lineTo(w - padRight, y)
    ctx.stroke()
    ctx.fillText(`${val}${props.unit}`, 2, y + 3)
  }
  if (ctx.setLineDash) {
    ctx.setLineDash([], 0)
  }

  // 绘制 X 轴时间标签
  const labelCount = props.labels.length
  if (labelCount > 0) {
    const pickIdx = labelCount <= 4
      ? props.labels.map((_, i) => i)
      : [0, Math.floor((labelCount - 1) / 3), Math.floor(((labelCount - 1) * 2) / 3), labelCount - 1]
    ctx.setFillStyle(textColor)
    ctx.setFontSize(10)
    pickIdx.forEach((idx, pos) => {
      const x = labelCount === 1 ? padLeft : padLeft + (plotW * idx) / (labelCount - 1)
      const label = props.labels[idx] || ''
      const offset = pos === pickIdx.length - 1 ? -28 : pos === 0 ? 0 : -14
      ctx.fillText(label, Math.max(padLeft, Math.min(w - 32, x + offset)), h - 5)
    })
  }

  // 绘制折线与面积填充
  props.series.forEach((s) => {
    const pts = s.data || []
    if (pts.length === 0) return

    const coords = pts.map((v, idx) => {
      const x = pts.length === 1 ? padLeft + plotW / 2 : padLeft + (plotW * idx) / (pts.length - 1)
      const clamped = Math.max(0, Math.min(maxY, Number(v) || 0))
      const y = padTop + plotH * (1 - clamped / maxY)
      return { x, y }
    })

    if (s.fill && coords.length > 1) {
      const minY = Math.min(...coords.map((p) => p.y))
      const grad = ctx.createLinearGradient(0, minY, 0, padTop + plotH)
      grad.addColorStop(0, hexToRgba(s.color, dark ? 0.28 : 0.2))
      grad.addColorStop(1, hexToRgba(s.color, 0.01))
      ctx.beginPath()
      ctx.moveTo(coords[0].x, padTop + plotH)
      coords.forEach((p) => ctx.lineTo(p.x, p.y))
      ctx.lineTo(coords[coords.length - 1].x, padTop + plotH)
      ctx.closePath()
      ctx.setFillStyle(grad)
      ctx.fill()
    }

    ctx.beginPath()
    ctx.setStrokeStyle(s.color)
    ctx.setLineWidth(s.dashed ? 1.8 : 2.2)
    if (ctx.setLineDash) {
      ctx.setLineDash(s.dashed ? [4, 3] : [], 0)
    }
    coords.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    })
    ctx.stroke()
    if (ctx.setLineDash) {
      ctx.setLineDash([], 0)
    }

    // 末点高亮圆点
    const last = coords[coords.length - 1]
    ctx.beginPath()
    ctx.arc(last.x, last.y, 3.5, 0, Math.PI * 2)
    ctx.setFillStyle(dark ? '#151e2e' : '#ffffff')
    ctx.fill()
    ctx.setLineWidth(2)
    ctx.setStrokeStyle(s.color)
    ctx.stroke()
  })

  ctx.draw()
}

function measureAndDraw() {
  nextTick(() => {
    if (!instance) return
    uni
      .createSelectorQuery()
      .in(instance)
      .select(`#${props.canvasId}`)
      .boundingClientRect((rect) => {
        const box = Array.isArray(rect) ? rect[0] : rect
        if (box && box.width && box.width > 0) {
          canvasWidth = box.width
        }
        drawChart()
      })
      .exec()
  })
}

onMounted(measureAndDraw)

watch(
  () => [props.labels, props.series, appStore.themeMode],
  () => {
    measureAndDraw()
  },
  { deep: true }
)
</script>

<style scoped lang="scss">
.trend-wrap {
  width: 100%;
}

.trend-canvas {
  width: 100%;
  display: block;
}
</style>
