<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import type { ProbeTarget } from '@/types/cfsm'
import type { ProbeSeriesMap } from '@/domain/probe-window'
import { probeTrendOptions } from '@/domain/probe-trends'
import { useThemeSettingsStore } from '@/stores/theme-settings'
import '@/utils/echarts'

const props = defineProps<{
  targets: readonly ProbeTarget[]
  latency: ProbeSeriesMap
  loss: ProbeSeriesMap
}>()
const theme = useThemeSettingsStore()
const option = computed(() => probeTrendOptions(
  props.targets,
  props.latency,
  props.loss,
  theme.runtime.colorVisionMode === '色觉友好',
))
</script>

<template>
  <VChart v-if="option" class="node-probe__chart" :option="option" autoresize aria-hidden="true" />
</template>
