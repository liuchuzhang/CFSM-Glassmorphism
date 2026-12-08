import type { EChartsOption, LineSeriesOption } from 'echarts'
import type { ProbeTarget } from '@/types/cfsm'
import type { GlassLatencySample } from '@/types/glassmorphism'
import { probeSeriesFor, type ProbeSeriesMap } from '@/domain/probe-window'
import { getLoadChartPalette } from '@/utils/chart-palette'

function plotData(points: GlassLatencySample[]): Array<[number, number | null]> {
  return points.map(({ timestamp, value }) => [
    timestamp,
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null,
  ])
}

export function probeTrendOptions(
  targets: readonly ProbeTarget[],
  latency: ProbeSeriesMap,
  loss: ProbeSeriesMap,
  accessible: boolean,
): EChartsOption | null {
  const palette = getLoadChartPalette(accessible)
  const grids: NonNullable<EChartsOption['grid']> = []
  const xAxes: NonNullable<EChartsOption['xAxis']> = []
  const yAxes: NonNullable<EChartsOption['yAxis']> = []
  const series: LineSeriesOption[] = []
  const rowHeight = 100 / targets.length

  for (const [row, target] of targets.entries()) {
    const latencyData = plotData(probeSeriesFor(latency, target))
    const lossData = plotData(probeSeriesFor(loss, target))
    const timestamps = [...latencyData, ...lossData].map(([time]) => time)
    if (![...latencyData, ...lossData].some(([, value]) => value !== null)) continue
    const gridIndex = grids.length
    const minTime = Math.min(...timestamps)
    const maxTime = Math.max(...timestamps)
    const xAxisIndex = xAxes.length
    grids.push({ top: `${row * rowHeight + rowHeight * 0.15}%`, height: `${rowHeight * 0.7}%`, left: 2, right: 2 })
    xAxes.push({
      gridIndex, type: 'time', show: false,
      min: minTime === maxTime ? minTime - 1000 : minTime,
      max: minTime === maxTime ? maxTime + 1000 : maxTime,
    })

    for (const [data, color, isLoss] of [
      [latencyData, palette.senary, false],
      [lossData, palette.secondary, true],
    ] as const) {
      const values = data.flatMap(([, value]) => value === null ? [] : [value])
      if (values.length === 0) continue
      const min = Math.min(...values)
      const max = Math.max(...values)
      const pad = Math.max((max - min) * 0.15, 1)
      const yAxisIndex = yAxes.length
      yAxes.push({
        gridIndex, type: 'value', show: false,
        min: isLoss ? -0.1 : min - pad,
        max: isLoss ? Math.max(5, max * 1.05) : max + pad,
      })
      series.push({
        type: 'line', data, xAxisIndex, yAxisIndex,
        silent: true, connectNulls: false, smooth: 0.3, smoothMonotone: 'x',
        showSymbol: true, symbol: 'circle',
        symbolSize: (_, { dataIndex }) => (
          data[dataIndex - 1]?.[1] == null && data[dataIndex + 1]?.[1] == null ? 3 : 0
        ),
        itemStyle: { color },
        lineStyle: { color, width: 1, type: isLoss ? 'dashed' : 'solid', opacity: isLoss ? 0.8 : 1 },
        ...(isLoss ? {} : { areaStyle: { color, opacity: 0.12 } }),
      })
    }
  }

  return series.length ? {
    animation: false,
    grid: grids,
    xAxis: xAxes,
    yAxis: yAxes,
    series,
  } : null
}
