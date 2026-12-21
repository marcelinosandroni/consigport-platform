import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { HydratingAgenda } from './hydrating-agenda.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The agenda that waits for the services.
 *
 * The server render drew the shell because the API went silent; the
 * island asks again every two seconds. The clock is fake and the fetch is
 * a stub: the rule under test is the shape — the skeleton while the
 * silence holds, the table when the API answers, the named state when the
 * API refuses.
 */

const URL_AGENDA = 'http://localhost:8080/api/v1/beneficiaries/BEN-001/agenda'

const agendaPayload = () => ({
  beneficiaryId: 'BEN-001',
  installments: [
    { installmentId: 'PAR-001', agreementId: 'AGR-001', amount: 450, discountDate: '2026-12-05', status: 'OPEN' },
  ],
})

/** A fetch that fails while the script says it fails. */
const stubbedFetch = (failures: number, payload?: unknown, status = 200) => {
  let calls = 0
  return async () => {
    calls += 1
    if (calls <= failures) {
      throw new TypeError('fetch failed')
    }
    return new Response(JSON.stringify(payload ?? agendaPayload()), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

const renderIsland = () =>
  render(
    <I18nProvider>
      <HydratingAgenda beneficiaryId='BEN-001' locale='pt-BR' />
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

describe('HydratingAgenda', () => {
  it('draws the skeleton and says why while the API is silent', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    renderIsland()
    await settle()

    // The wait has a voice that does not repeat itself.
    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toHaveTextContent('Os dados chegam assim que os serviços acordam.')
    expect(screen.queryByText('PAR-001')).not.toBeInTheDocument()
  })

  it('hydrates the agenda when the services answer', async () => {
    // One unanswered ask — the wake in progress — then the answer.
    vi.stubGlobal('fetch', stubbedFetch(1))

    renderIsland()
    await settle()

    expect(screen.queryByText('PAR-001')).not.toBeInTheDocument()

    await settle(2000)

    expect(screen.getByText('PAR-001')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Parcelas do beneficiário' })).toBeInTheDocument()
  })

  it('names the state when the API wakes up and refuses', async () => {
    vi.stubGlobal(
      'fetch',
      stubbedFetch(
        0,
        {
          code: 'BENEFICIARY_NOT_FOUND',
          message: 'A Central não conhece este beneficiário.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:00Z',
          path: URL_AGENDA,
          details: [],
        },
        404,
      ),
    )

    renderIsland()
    await settle()

    expect(screen.getByText('A Central não conhece este beneficiário.')).toBeInTheDocument()
  })

  it('asks for the consent when the API wakes up without one', async () => {
    vi.stubGlobal(
      'fetch',
      stubbedFetch(
        0,
        {
          code: 'AUTHORIZATION_REQUIRED',
          message: 'O beneficiário informado não tem consentimento registrado.',
          locale: 'pt-BR',
          timestamp: '2026-11-28T10:00:00Z',
          path: URL_AGENDA,
          details: [],
        },
        403,
      ),
    )

    renderIsland()
    await settle()

    // The missing consent gets its own quiet state, named by the
    // catalog of the interface: the island says what the server render
    // would say, without inventing a navigation of its own.
    expect(screen.getByText('Consentimento')).toBeInTheDocument()
    expect(screen.getByText('Autorize o convênio para continuar.')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})