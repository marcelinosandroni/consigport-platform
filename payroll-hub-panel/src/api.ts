/**
 * Cliente de dados do painel. Todos os caminhos são relativos à própria origem:
 * o container do painel faz reverse-proxy de `/_panel/*`, `/_admin/*` e
 * `/autorizacoes` para o mock, então não há CORS (§3 da especificação).
 */

type MetricMinute = { minuto: string; count: number }
type Latency = { p50: number | null; p95: number | null; samples: number }
type Totals = { requisicoes: number; erros: number; requisicoesHoje: number }
export type Metrics = {
  windowMinutes: number
  requestsPerMinute: MetricMinute[]
  latencyMs: Latency
  activePolls: number
  totals: Totals
}
export type HealthCheck = { name: string; status: string; detail: string }
export type Health = { status: string; checks: HealthCheck[] }
export type PanelEvent = { timestamp: string; type: string; actor: string; detail: string }
export type Chaos = {
  agendaForceError: boolean
  statusForceTimeout: boolean
  rejectByMargin: boolean
  confirmationDelaySeconds: number
  sleeping: boolean
  activeSinceSeconds: number
}
export type ChaosPatch = {
  agendaForceError?: boolean
  statusForceTimeout?: boolean
  rejectByMargin?: boolean
  confirmationDelaySeconds?: number
  sleeping?: boolean
}

async function json<Result>(input: string, init?: RequestInit): Promise<Result> {
  const response = await fetch(input, init)
  if (!response.ok) {
    const error = new Error(`${response.url} → ${response.status}`) as Error & {
      status: number
    }
    error.status = response.status
    throw error
  }
  return (await response.json()) as Result
}

export function fetchMetrics(): Promise<Metrics> {
  return json<Metrics>('/_panel/metrics')
}

export function fetchHealth(): Promise<Health> {
  return json<Health>('/_panel/health')
}

export function fetchEvents(): Promise<PanelEvent[]> {
  return json<PanelEvent[]>('/_panel/events')
}

export function fetchChaos(): Promise<Chaos> {
  return json<Chaos>('/_panel/chaos')
}

export function putChaos(patch: ChaosPatch): Promise<Chaos> {
  return json<Chaos>('/_panel/chaos', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export function resetChaos(): Promise<Chaos> {
  return json<Chaos>('/_panel/chaos/reset', { method: 'POST' })
}

export function resetFixtures(): Promise<void> {
  return (async () => {
    const response = await fetch('/_admin/reset', { method: 'POST' })
    if (!response.ok) {
      const error = new Error(`${response.url} → ${response.status}`) as Error & {
        status: number
      }
      error.status = response.status
      throw error
    }
  })()
}
