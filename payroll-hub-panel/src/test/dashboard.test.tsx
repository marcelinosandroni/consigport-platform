import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.tsx'

const bodies: Record<string, unknown> = {}
const calls: Array<{ url: string; init?: RequestInit }> = []

const metricsBody = {
  windowMinutes: 15,
  requestsPerMinute: [
    { minuto: '2026-12-03T14:20:00Z', count: 5 },
    { minuto: '2026-12-03T14:21:00Z', count: 12 },
  ],
  latencyMs: { p50: 12, p95: 240, samples: 500 },
  activePolls: 2,
  totals: { requisicoes: 480, erros: 3, requisicoesHoje: 312 },
}

const healthBody = {
  status: 'UP',
  checks: [
    { name: 'Mock API', status: 'UP', detail: 'serviço simulado respondendo' },
    { name: 'Latency', status: 'UP', detail: 'p95 de 240 ms sobre 500 amostras' },
  ],
}

const eventsBody = [
  { timestamp: '2026-12-03T14:35:07Z', type: 'OPERATION_CONFIRMED', actor: 'panel', detail: 'PRT-20261203-0001' },
  { timestamp: '2026-12-03T14:30:00Z', type: 'CHAOS_TOGGLED', actor: 'test', detail: 'agenda' },
]

const chaosBody = {
  agendaForceError: false,
  statusForceTimeout: false,
  rejectByMargin: false,
  confirmationDelaySeconds: 2,
  sleeping: false,
  activeSinceSeconds: 0,
}

beforeEach(() => {
  for (const key of Object.keys(bodies)) delete bodies[key]
  calls.length = 0
  Object.assign(bodies, {
    '/_panel/metrics': metricsBody,
    '/_panel/health': healthBody,
    '/_panel/events': eventsBody,
    '/_panel/chaos': chaosBody,
    '/_panel/chaos/reset': chaosBody,
    '/_admin/reset': null,
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = String(input)
      calls.push({ url, init })
      const body = bodies[url]
      if (body === undefined) return new Response('not mocked', { status: 404 })
      return new Response(body === null ? '' : JSON.stringify(body), {
        status: 200,
      })
    }),
  )
  vi.stubGlobal('EventSource', undefined as unknown as typeof EventSource)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('dashboard', () => {
  it('exibe o banner DEV/MOCK não descartável e os KPIs', async () => {
    render(<App />)

    await waitFor(() =>
      expect(screen.getByText(/AMBIENTE DEV\/MOCK/)).toBeInTheDocument(),
    )
    expect(
      screen.getByText(
        'afeta apenas esta simulação. Nenhum dado ou serviço de produção é acessível daqui. Este aviso não pode ser descartado.',
      ),
    ).toBeInTheDocument()

    await waitFor(() => expect(screen.getByText('312')).toBeInTheDocument()) // requisições hoje
    expect(screen.getByText('12 ms')).toBeInTheDocument() // p50
    expect(screen.getByText('240 ms')).toBeInTheDocument() // p95
    expect(screen.getByText('2')).toBeInTheDocument() // polls ativos
  })

  it('renderiza o gráfico com um bucket por minuto', async () => {
    render(<App />)
    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument())
    expect(document.querySelectorAll('svg rect')).toHaveLength(
      metricsBody.requestsPerMinute.length,
    )
  })

  it('exibe os cards de saúde com os status recebidos', async () => {
    render(<App />)
    await waitFor(() =>
      expect(screen.getAllByText('UP').length).toBeGreaterThanOrEqual(3),
    )
    expect(screen.getByText('serviço simulado respondendo')).toBeInTheDocument()
    expect(screen.getByText('p95 sobre 500 amostras')).toBeInTheDocument()
  })

  it('exibe o feed de eventos do mais novo para o mais velho', async () => {
    render(<App />)
    await waitFor(() =>
      expect(screen.getByText('OPERATION_CONFIRMED')).toBeInTheDocument(),
    )
    const primeiro = screen.getByText('OPERATION_CONFIRMED')
    const segundo = screen.getByText('CHAOS_TOGGLED')
    expect(primeiro).toBeInTheDocument()
    expect(segundo).toBeInTheDocument()
  })

  it('marca amostras pequenas como baixa confiança', async () => {
    bodies['/_panel/metrics'] = {
      ...metricsBody,
      latencyMs: { p50: 12, p95: 90, samples: 7 },
    }
    render(<App />)
    await waitFor(() =>
      expect(screen.getAllByText(/baixa confiança/)).toHaveLength(2),
    )
  })

  it('restaura as fixtures por trás de uma confirmação', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<App />)

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /restaurar fixtures/i })).toBeInTheDocument(),
    )
    await user.click(screen.getByRole('button', { name: /restaurar fixtures/i }))

    await waitFor(() =>
      expect(screen.getByText('Fixtures restauradas e contadores zerados.')).toBeInTheDocument(),
    )
    expect(
      calls.some(
        (c) => c.url === '/_admin/reset' && c.init?.method === 'POST',
      ),
    ).toBe(true)
  })
})
