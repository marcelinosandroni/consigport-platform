import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { HydratingTimeline } from './hydrating-timeline.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The trail that waits for the services.
 *
 * The server render drew the shell because the API went silent; the
 * island asks again every two seconds. The clock is fake and the fetch is
 * a stub: the rule under test is the shape — the skeleton while the
 * silence holds, the trail when the API answers.
 */

const events = () => ({
  operationId: 'OP-1',
  events: [
    {
      eventId: 1,
      previousStatus: null,
      newStatus: 'CREATED',
      eventType: 'OPERATION_CREATED',
      details: 'Operação criada com 1 parcela',
      rawPayload: null,
      createdAt: '2026-11-28T10:00:05Z',
    },
  ],
})

const renderIsland = () =>
  render(
    <I18nProvider>
      <HydratingTimeline operationId='OP-1' locale='pt-BR' />
    </I18nProvider>,
  )

const settle = async (milliseconds = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('HydratingTimeline', () => {
  it('draws the skeleton and says why while the API is silent', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    renderIsland()
    await settle()

    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toHaveTextContent('Os dados chegam assim que os serviços acordam.')
    expect(screen.queryByText('Operação criada')).not.toBeInTheDocument()
  })

  it('hydrates the trail when the services answer', async () => {
    let calls = 0
    vi.stubGlobal('fetch', async () => {
      calls += 1
      if (calls === 1) {
        throw new TypeError('fetch failed')
      }
      return new Response(JSON.stringify(events()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    })

    renderIsland()
    await settle()

    await settle(2000)

    // The trail is read, not rewritten: the event is on the screen.
    expect(screen.getByText('Operação criada com 1 parcela')).toBeInTheDocument()
  })

  it('says the trail is empty when the operation has no events yet', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(JSON.stringify({ operationId: 'OP-1', events: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    renderIsland()
    await settle()

    expect(screen.getByText('A operação ainda não tem eventos.')).toBeInTheDocument()
  })

  it('names the unknown operation as the unknown one, not as a failure', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(
        JSON.stringify({
          code: 'OPERATION_NOT_FOUND',
          message: 'A operação informada não existe.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:05Z',
          path: '/api/v1/portability-operations/OP-1/events',
          details: [],
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderIsland()
    await settle()

    expect(screen.getByText('A operação não existe.')).toBeInTheDocument()
  })

  it('names any other refusal as a failure of the read', async () => {
    vi.stubGlobal('fetch', async () =>
      new Response(
        JSON.stringify({
          code: 'INTERNAL_ERROR',
          message: 'Falha interna.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:05Z',
          path: '/api/v1/portability-operations/OP-1/events',
          details: [],
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    renderIsland()
    await settle()

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
  })
})