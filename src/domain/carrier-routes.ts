import type { CarrierRouteTrace, RouteCarrier, RouteDirection, RouteStatus } from '@/types/cfsm'

export const CHINA_ROUTE_CARRIERS = [
  { id: 'ct', label: '电信' },
  { id: 'cu', label: '联通' },
  { id: 'cm', label: '移动' },
] as const satisfies readonly { id: RouteCarrier, label: string }[]

export const ROUTE_DIRECTIONS = [
  { id: 'forward', label: '去程', shortLabel: '去' },
  { id: 'reverse', label: '回程', shortLabel: '回' },
] as const satisfies readonly { id: RouteDirection, label: string, shortLabel: string }[]

const backboneNames = new Map([
  ['4134', '163'], ['4812', '163'], ['4809', 'CN2'],
  ['4837', '169'], ['17621', '169'], ['9929', '9929'], ['10099', '联通国际'],
  ['9808', '移动骨干'], ['58453', 'CMI'], ['58807', 'CMIN2'],
])

const accessNetworkNames = new Map([
  ['63835', '电信接入'], ['140365', '电信接入'], ['56047', '移动接入'],
])

const routeStatuses: Record<RouteStatus, string> = {
  reached: '已到达',
  partial: '部分跳点响应',
  timeout: '无响应',
  unavailable: '无可用探针',
  rateLimited: '探测限流',
  error: '探测失败',
}

export function describeCarrierRoute(trace: CarrierRouteTrace, direction: RouteDirection) {
  const endpoint = direction === 'forward' || trace.status === 'reached' ? trace.endpointAsn : null
  const backbones = [...new Set(trace.asns.map((asn) => backboneNames.get(asn)).filter(Boolean))].join(' → ')
  const path = [...new Set(trace.asns.map((asn) => backboneNames.get(asn) ?? accessNetworkNames.get(asn)).filter(Boolean))].join(' → ')
  const endpointLabel = endpoint ? backboneNames.get(endpoint) ?? accessNetworkNames.get(endpoint) ?? `AS${endpoint}` : ''
  const guide = backbones || path || endpointLabel
  const status = routeStatuses[trace.status]
  const responding = trace.status === 'reached' || trace.status === 'partial'
  const text = guide && responding ? guide : status
  const hint = [status, !path && endpointLabel ? `${direction === 'forward' ? '探针网络' : '目标网络'} ${endpointLabel}` : path]
    .filter(Boolean).join(' · ')
  return { text, hint, partial: trace.status === 'partial' && text !== status, responding }
}

export function carrierRouteTime(timestamp: number): string {
  const time = new Date(timestamp)
  const hhmm = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(time)
  return `${time.getMonth() + 1}-${time.getDate()} ${hhmm}`
}
