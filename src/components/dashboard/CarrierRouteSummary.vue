<script setup lang="ts">
import { computed } from 'vue'
import { carrierRouteTime, CHINA_ROUTE_CARRIERS, describeCarrierRoute, ROUTE_DIRECTIONS } from '@/domain/carrier-routes'
import type { CarrierRouteSummary } from '@/types/cfsm'

const props = defineProps<{ summary: CarrierRouteSummary | null }>()
const rows = computed(() => {
  const routes = props.summary?.routes
  return routes ? CHINA_ROUTE_CARRIERS.map(({ id, label }) => ({
    id,
    label,
    traces: ROUTE_DIRECTIONS.map((direction) => {
      const trace = routes[direction.id][id]
      return { ...direction, ...describeCarrierRoute(trace, direction.id), city: trace.city }
    }),
  })) : []
})
</script>

<template>
  <section class="carrier-routes" aria-label="三网线路">
    <h3 class="carrier-routes__title">
      三网线路
    </h3>
    <p v-if="!summary" class="carrier-routes__empty">
      暂无采集结果
    </p>
    <template v-else>
      <table class="carrier-routes__table">
        <colgroup><col class="carrier-routes__carrier-col"><col><col></colgroup>
        <thead>
          <tr>
            <td></td>
            <th v-for="direction in ROUTE_DIRECTIONS" :key="direction.id" scope="col">
              {{ direction.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <th scope="row">
              {{ row.label }}
            </th>
            <td v-for="trace in row.traces" :key="trace.id">
              <span
                class="carrier-routes__badge"
                :class="[`carrier-routes__badge--${trace.id}`, { 'carrier-routes__badge--muted': !trace.responding }]"
                :title="trace.hint"
              ><span>{{ trace.text }}</span><span v-if="trace.partial" aria-label="部分跳点响应">*</span></span>
              <small v-if="trace.city" class="carrier-routes__city" :title="trace.city">{{ trace.city }}</small>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="carrier-routes__times">
        <span v-for="direction in ROUTE_DIRECTIONS" :key="direction.id">
          {{ direction.shortLabel }} <time :datetime="new Date(summary.measuredAt).toISOString()">{{ carrierRouteTime(summary.measuredAt) }}</time>
        </span>
      </div>
    </template>
  </section>
</template>
