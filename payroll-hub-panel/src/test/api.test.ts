import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchChaos,
  fetchEvents,
  fetchHealth,
  fetchMetrics,
  putChaos,
  resetChaos,
  resetFixtures,
} from '../api.ts'

const calls: Array<{ url: string; init?: RequestInit }> = []
const bodies: Record<string, unknown> = {}

beforeEach(() => {
  calls.length = 0
  for (const key of Object.keys(bodies)) delete bodies[key]
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      const body = bodies[url]
      if (body === undefined) {
        return new Response(JSON.stringify({ error: 'not mocked' }), {
          status: 404,
        })
      }
      return new Response(JSON.stringify(body), { status: 200 })
    }),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function mock(url: string, body: unknown) {
  bodies[url] = body
}

describe('cliente de dados do painel', () => {
  it('fetchMetrics consome GET /_panel/metrics', async () => {
    mock(
      '/_panel/metrics',
      { windowMinutes: 15, requestsPerMinute: [], latencyMs: { p50: null, p95: null, samples: 0 }, activePolls: 0, totals: { requisicoes: 0, erros: 0, requisicoesHoje: 0 } },
    )
    const metrics = await fetchMetrics()
    expect(calls).toEqual([{ url: '/_panel/metrics', init: undefined }])
    expect(metrics.windowMinutes).toBe(15)
  })

  it('fetchHealth consome GET /_panel/health', async () => {
    mock('/_panel/health', { status: 'UP', checks: [] })
    const health = await fetchHealth()
    expect(calls).toEqual([{ url: '/_panel/health', init: undefined }])
    expect(health.status).toBe('UP')
  })

  it('fetchEvents consome GET /_panel/events', async () => {
    mock('/_panel/events', [])
    const events = await fetchEvents()
    expect(calls).toEqual([{ url: '/_panel/events', init: undefined }])
    expect(events).toEqual([])
  })

  it('fetchChaos consome GET /_panel/chaos', async () => {
    mock('/_panel/chaos', { agendaForceError: false, statusForceTimeout: false, rejectByMargin: false, confirmationDelaySeconds: 2, sleeping: false, activeSinceSeconds: 0 })
    const chaos = await fetchChaos()
    expect(calls).toEqual([{ url: '/_panel/chaos', init: undefined }])
    expect(chaos.confirmationDelaySeconds).toBe(2)
  })

  it('putChaos envia PUT com o patch no corpo', async () => {
    mock('/_panel/chaos', { agendaForceError: true, confirmationDelaySeconds: 5 })
    await putChaos({ confirmationDelaySeconds: 5 })
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe('/_panel/chaos')
    expect(calls[0]?.init?.method).toBe('PUT')
    const body = calls[0]?.init?.body
    expect(body).toBeDefined()
    expect(JSON.parse(String(body))).toEqual({ confirmationDelaySeconds: 5 })
  })

  it('resetChaos envia POST /_panel/chaos/reset', async () => {
    mock('/_panel/chaos/reset', { agendaForceError: false, confirmationDelaySeconds: 2 })
    await resetChaos()
    expect(calls).toEqual([{ url: '/_panel/chaos/reset', init: { method: 'POST' } }])
  })

  it('resetFixtures envia POST /_admin/reset', async () => {
    bodies['/_admin/reset'] = null
    await resetFixtures()
    expect(calls).toEqual([{ url: '/_admin/reset', init: { method: 'POST' } }])
  })
})
