import type { ProbeValue } from '@/types/cfsm'
import type { GlassLatencySample } from '@/types/glassmorphism'

export const SPARKLINE_WIDTH = 120
export const SPARKLINE_HEIGHT = 28

// The compact chart uses the towersip Sparkline's scale and open-ended gradient.
function displayDomain(values: number[]): [number, number] {
  const sorted = [...values].sort((a, b) => a - b)
  const min = sorted[0] ?? 0
  const max = sorted.at(-1) ?? min
  if (min === max) {
    const pad = Math.max(1, min * 0.08)
    return [min - pad, max + pad]
  }
  const index = (sorted.length - 1) * 0.95
  const low = sorted[Math.floor(index)] ?? min
  const high = sorted[Math.ceil(index)] ?? max
  const p95 = low + (high - low) * (index % 1)
  const ceiling = p95 > min && max > p95 * 1.8 ? p95 + (max - min) * 0.12 : max
  const pad = Math.max(0.5, (ceiling - min) * 0.08)
  return [min - pad, ceiling + pad]
}

interface Point { x: number, y: number }

export function latencySparkline(samples: readonly GlassLatencySample[]) {
  const padding = 2
  const baseline = SPARKLINE_HEIGHT - padding
  const firstTime = samples[0]?.timestamp ?? 0
  const timeSpan = (samples.at(-1)?.timestamp ?? firstTime) - firstTime
  const positions = samples.map(({ timestamp }, index) => (
    timeSpan > 0 ? (timestamp - firstTime) / timeSpan : samples.length === 1 ? 0.5 : index / (samples.length - 1)
  ))
  const values = samples.map(({ value }) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null)
  const [min, max] = displayDomain(values.filter((value): value is number => value !== null))
  const strokes: string[] = []
  const fills: string[] = []
  const dots: Point[] = []
  let segment: Point[] = []

  function finishSegment() {
    const first = segment[0]
    const last = segment.at(-1)
    if (!first || !last) return
    if (segment.length === 1) {
      dots.push({ x: Math.min(SPARKLINE_WIDTH - 1.5, Math.max(1.5, first.x)), y: first.y })
    } else {
      let path = `M ${first.x} ${first.y}`
      for (let i = 1; i < segment.length; i += 1) {
        const previous = segment[i - 1]!
        const next = segment[i]!
        const middleX = (previous.x + next.x) / 2
        path += ` C ${middleX} ${previous.y} ${middleX} ${next.y} ${next.x} ${next.y}`
      }
      strokes.push(path)
      fills.push(`${path} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`)
    }
    segment = []
  }

  values.forEach((value, index) => {
    if (value === null) {
      finishSegment()
      return
    }
    const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)))
    segment.push({ x: positions[index]! * SPARKLINE_WIDTH, y: baseline - ratio * (baseline - padding) })
  })
  finishSegment()
  return { positions, strokes, fills, dots }
}

export function nearestSparklineIndex(positions: readonly number[], ratio: number): number {
  let closest = 0
  for (let index = 1; index < positions.length; index += 1) {
    if (Math.abs(positions[index]! - ratio) < Math.abs(positions[closest]! - ratio)) closest = index
  }
  return closest
}

export function probeSignal(value: ProbeValue, kind: 'latency' | 'loss'): number | undefined {
  if (value === null) return kind === 'latency' ? 5 : undefined
  if (typeof value !== 'number') return undefined
  const limits = kind === 'latency' ? [60, 100, 160, 200] : [1, 3, 6, 9]
  const level = limits.findIndex(limit => value <= limit)
  return level === -1 ? 5 : level + 1
}
