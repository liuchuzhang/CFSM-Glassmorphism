<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import type { GlassLatencySample } from '@/types/glassmorphism'
import { latencySparkline, nearestSparklineIndex, SPARKLINE_HEIGHT, SPARKLINE_WIDTH } from '@/domain/probe-trends'

const props = defineProps<{ label: string, samples: readonly GlassLatencySample[] }>()
const gradientId = `probe-fill-${useId()}`
const tooltipId = `probe-tooltip-${useId()}`
const geometry = computed(() => latencySparkline(props.samples))
const hasSamples = computed(() => geometry.value.strokes.length > 0 || geometry.value.dots.length > 0)
const currentIndex = ref<number | null>(null)
const pinned = ref(false)
const track = ref<HTMLElement | null>(null)
const sample = computed(() => currentIndex.value === null ? undefined : props.samples[currentIndex.value])
const marker = computed(() => currentIndex.value === null ? 0 : (geometry.value.positions[currentIndex.value] ?? 0) * 100)
const clock = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

function close() {
  currentIndex.value = null
  pinned.value = false
}

function inspectPointer(event: PointerEvent) {
  const box = track.value?.getBoundingClientRect()
  if (!box?.width) return
  currentIndex.value = nearestSparklineIndex(geometry.value.positions, (event.clientX - box.left) / box.width)
}

function onPointerDown(event: PointerEvent) {
  pinned.value = event.pointerType === 'touch' || event.pointerType === 'pen'
  inspectPointer(event)
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerType === 'mouse' && !pinned.value) inspectPointer(event)
}

function inspectKey(event: KeyboardEvent) {
  const last = props.samples.length - 1
  if (event.key === 'Escape') {
    close()
  } else if (event.key === 'Home') {
    currentIndex.value = 0
  } else if (event.key === 'End') {
    currentIndex.value = last
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    const delta = event.key === 'ArrowLeft' ? -1 : 1
    currentIndex.value = Math.min(last, Math.max(0, (currentIndex.value ?? last) + delta))
  } else {
    return
  }
  event.preventDefault()
}

watch(pinned, (active, _, onCleanup) => {
  if (!active) return
  const onPointerOutside = (event: PointerEvent) => {
    if (event.target instanceof Node && !track.value?.contains(event.target)) close()
  }
  document.addEventListener('pointerdown', onPointerOutside, true)
  onCleanup(() => document.removeEventListener('pointerdown', onPointerOutside, true))
})
</script>

<template>
  <span
    v-if="hasSamples"
    ref="track"
    class="node-probe__hit"
    role="group"
    tabindex="0"
    :aria-label="`${label}延迟趋势`"
    :aria-describedby="sample ? tooltipId : undefined"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerleave="!pinned && close()"
    @click.stop
    @focus="currentIndex ??= samples.length - 1"
    @blur="!pinned && close()"
    @keydown.stop="inspectKey"
  >
    <svg
      class="node-probe__line"
      :viewBox="`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient :id="gradientId" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.28" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <path v-for="path in geometry.fills" :key="path" :d="path" :fill="`url(#${gradientId})`" />
      <path
        v-for="path in geometry.strokes"
        :key="path"
        :d="path"
        fill="none"
        stroke="currentColor"
        stroke-width="1.35"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <circle v-for="point in geometry.dots" :key="point.x" :cx="point.x" :cy="point.y" r="1.6" fill="currentColor" />
    </svg>
    <template v-if="sample">
      <span class="node-probe__marker" :style="{ left: `${marker}%` }" aria-hidden="true" />
      <span :id="tooltipId" class="node-probe__tooltip" :style="{ left: `${marker}%` }" role="tooltip">
        <time :datetime="new Date(sample.timestamp).toISOString()">{{ clock.format(sample.timestamp) }}</time>
        <span>{{ typeof sample.value === 'number' ? `${Math.round(sample.value)} ms` : '无采样数据' }}</span>
      </span>
    </template>
  </span>
</template>
