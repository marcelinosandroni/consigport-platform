import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchChaos,
  fetchEvents,
  fetchHealth,
  fetchMetrics,
  resetChaos,
  type Chaos,
  type Health,
  type Metrics,
  type PanelEvent,
} from './api.ts'
import { t } from './i18n.ts'
import DevMockBanner from './components/DevMockBanner.tsx'
import { KpiCard } from './components/KpiCard.tsx'
import MetricChart from './components/MetricChart.tsx'
import HealthCards from './components/HealthCards.tsx'
import ScenarioPanel from './components/ScenarioPanel.tsx'
import EventsFeed from './components/EventsFeed.tsx'
import ResetButton from './components/ResetButton.tsx'
import Layout from './components/Layout.tsx'

type Status = 'UP' | 'DEGRADED' | 'DOWN'

function numberOrDash(value: number | null): string {
  return value == null ? t('kpiNone') : value.toLocaleString('pt-BR')
}

function p95Status(p95: number | null): Status {
  if (p95 == null) return 'UP'
  if (p95 >= 800) return 'DOWN'
  if (p95 >= 250) return 'DEGRADED'
  return 'UP'
}

export default function App() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [health, setHealth] = useState<Health | null>(null)
  const [events, setEvents] = useState<PanelEvent[]>([])
  const [chaos, setChaos] = useState<Chaos | null>(null)
  const [frontendStatus, setFrontendStatus] = useState<Status>('UP')
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; message: string } | null>(
    null,
  )
  const esRef = useRef<EventSource | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const clearLive = useCallback(() => {
    if (esRef.current) {
      esRef.current.close()
      esRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const [m, h, e, c] = await Promise.all([
        fetchMetrics(),
        fetchHealth(),
        fetchEvents(),
        fetchChaos(),
      ])
      setMetrics(m)
      setHealth(h)
      setEvents(e)
      setChaos(c)
      setFrontendStatus('UP')
      setError(null)
      setLastUpdated(new Date().toLocaleTimeString('pt-BR', { hour12: false }))
    } catch (err) {
      const httpError = err as Error & { status?: number }
      setFrontendStatus(httpError.status != null && httpError.status >= 500 ? 'DOWN' : 'DEGRADED')
      setError(httpError.message ?? String(err))
    }
  }, [])

  const startPolling = useCallback(() => {
    clearLive()
    timerRef.current = setInterval(refresh, 5000)
  }, [clearLive, refresh])

  // SSE é o canal primário; o polling de 5 s é o fallback e, como garante a
  // frescura mesmo com SSE silencioso, roda sempre ao lado.
  useEffect(() => {
    setTimeout(() => void refresh(), 0)
    let es: EventSource | null = null
    try {
      es = new EventSource('/_panel/stream')
    } catch {
      // Sem suporte a EventSource: fica só no polling.
    }
    esRef.current = es
    if (!es) {
      startPolling()
      return undefined
    }
    es.onopen = () => {
      setError(null)
    }
    es.onmessage = (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data)
        if (ev.type === 'metrics') setMetrics(payload)
        else if (ev.type === 'event') {
          setEvents(Array.isArray(payload) ? payload : [payload])
        } else if (ev.type === 'health') setHealth(payload)
        else if (ev.type === 'chaos') setChaos(payload)
        setFrontendStatus('UP')
        setError(null)
        setLastUpdated(new Date().toLocaleTimeString('pt-BR', { hour12: false }))
      } catch {
        // Mensagem SSE malformada: ignora, o polling corrige na próxima rodada.
      }
    }
    es.onerror = () => {
      es.close()
      esRef.current = null
      startPolling()
    }
    return () => {
      es.close()
      esRef.current = null
    }
  }, [refresh, startPolling])

  const handleResetChaos = useCallback(async () => {
    try {
      await resetChaos()
      await refresh()
      setToast({ kind: 'ok', message: t('resetOk') })
    } catch {
      setToast({ kind: 'error', message: t('resetError') })
    }
  }, [refresh])

  const handleResetFixtures = useCallback(
    async (ok: boolean, message: string) => {
      if (ok) {
        await refresh()
      }
      setToast({ kind: ok ? 'ok' : 'error', message })
    },
    [refresh],
  )

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(id)
  }, [toast])

  const checkByName = (name: string) =>
    health?.checks.find((check) => check.name === name)

  const mockApi = checkByName(t('healthMockApi'))
  const latencyMs = metrics?.latencyMs
  const p95 = latencyMs?.p95 ?? null
  const p50 = latencyMs?.p50 ?? null
  const samples = latencyMs?.samples ?? 0
  const p95StatusValue = p95Status(p95)

  return (
    <Layout
      statusPill={
        <span
          className="flex items-center gap-space-xs font-mono text-label-mono"
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full border border-border-prominent ${
              frontendStatus === 'UP'
                ? 'bg-[var(--color-secondary)]'
                : frontendStatus === 'DEGRADED'
                ? 'bg-[var(--color-primary)]'
                : 'bg-[var(--color-error)]'
            }`}
          />
          {frontendStatus === 'UP' ? t('healthUp') : t('healthDegraded')}
        </span>
      }
    >
      <DevMockBanner />
      {error && (
        <div
          role="alert"
          className="mb-space-lg rounded border border-[var(--color-error)]/50 bg-[var(--color-error-container)]/10 p-space-md text-[var(--color-error-container)] text-body-sm font-mono"
        >
          {error}
        </div>
      )}
      {toast && (
        <div
          role="alert"
          className="mb-space-lg rounded border border-[var(--color-secondary)]/50 bg-[var(--color-secondary-container)]/10 p-space-md text-[var(--color-on-secondary-container)] text-body-sm font-mono"
        >
          {toast.message}
        </div>
      )}

      <section aria-label={t('kpiRequestsToday')} className="mb-space-lg">
        <h2 className="text-label-mono uppercase mb-space-md">
          {t('kpiRequestsToday')}
        </h2>
        <div className="grid gap-space-md md:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label={t('kpiRequestsToday')}
            value={numberOrDash(metrics?.totals.requisicoesHoje ?? null)}
            sub={t('kpiWindow')}
          />
          <KpiCard
            label={t('kpiLatencyP50')}
            value={`${numberOrDash(p50 ?? null)} ms`}
            sub={
              samples > 0
                ? samples < 30
                  ? `${t('kpiSamples', { s: samples })} — ${t('kpiLowConfidence')}`
                  : t('kpiSamples', { s: samples })
                : 'sem amostras ainda'
            }
          />
          <KpiCard
            label={t('kpiLatencyP95')}
            value={`${numberOrDash(p95 ?? null)} ms`}
            status={p95StatusValue.toLowerCase() as 'up' | 'degraded' | 'down'}
            sub={
              samples > 0
                ? samples < 30
                  ? `${t('kpiSamples', { s: samples })} — ${t('kpiLowConfidence')}`
                  : t('kpiSamples', { s: samples })
                : 'sem amostras ainda'
            }
          />
          <KpiCard
            label={t('kpiActivePolls')}
            value={numberOrDash(metrics?.activePolls ?? null)}
            sub={t('kpiPollsHelp')}
          />
        </div>
      </section>

      <MetricChart minutes={metrics?.requestsPerMinute ?? []} />

      <section className="mb-space-lg">
        <HealthCards
          mockApi={{
            name: t('healthMockApi'),
            status: mockApi?.status as Status,
            detail:
              mockApi?.detail ??
              (frontendStatus === 'UP' ? t('healthDetailMockUp') : 'sem dados recentes'),
          }}
          frontend={{
            name: t('healthFrontend'),
            status: frontendStatus,
            detail: t('healthDetailFrontendFresh'),
          }}
          latency={{
            name: t('healthLatency'),
            status: p95StatusValue,
            detail:
              samples > 0
                ? `${t('healthDetailLatencySamples', { s: samples })} ${
                    p95StatusValue === 'UP'
                      ? ''
                      : p95StatusValue === 'DEGRADED'
                      ? '— acima de 250 ms'
                      : '— acima de 800 ms'
                  }`
                : t('healthDetailLatencySamples', { s: 0 }),
          }}
        />
      </section>

      <ScenarioPanel chaos={chaos} onClear={handleResetChaos} />
      <EventsFeed events={events} />
      <div className="mt-space-lg flex gap-space-sm">
        <ResetButton onReset={handleResetFixtures} />
      </div>

      <p className="mt-space-lg text-body-sm text-text-muted font-mono">
        {lastUpdated ?? t('kpiNone')}
      </p>
    </Layout>
  )
}
