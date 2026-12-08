import { describe, expect, it } from 'vitest'
import { describeCarrierRoute } from '@/domain/carrier-routes'
import { normalizeServer } from '@/services/cfsm/adapters'
import { toGlassServer } from '@/services/cfsm/glassmorphism-adapter'

describe('可选的三网线路摘要', () => {
  const source = { base: 'https://status.example', label: 'status.example' }
  const trace = { status: 'reached', asns: ['58453', '9808', '9808', '56047'], endpointAsn: '56047', city: 'Changsha' }

  it('支持旧 Worker 以及尚未上报的节点', () => {
    expect(toGlassServer(normalizeServer({ id: 'hk' }, source), null).routeSummary).toBeUndefined()
    expect(toGlassServer(normalizeServer({ id: 'hk', route_summary: null }, source), null).routeSummary).toBeNull()
  })

  it('回程保留真实骨干顺序并去重，去程无法识别跳点时如实标注探针网络', () => {
    const group = { ct: trace, cu: trace, cm: trace }
    const server = normalizeServer({
      id: 'hk',
      route_summary: {
        measuredAt: 1760000000000,
        routes: { forward: group, reverse: group },
      },
    }, source)
    const mobile = toGlassServer(server, null).routeSummary?.routes.reverse.cm
    expect(mobile && describeCarrierRoute(mobile, 'reverse')).toMatchObject({
      text: 'CMI → 移动骨干', hint: '已到达 · CMI → 移动骨干 → 移动接入',
    })
    expect(mobile).not.toHaveProperty('city')
    expect(mobile && describeCarrierRoute({ ...mobile, asns: [], status: 'partial' }, 'forward'))
      .toMatchObject({ text: '移动接入', hint: '部分跳点响应 · 探针网络 移动接入', partial: true })
  })
})
