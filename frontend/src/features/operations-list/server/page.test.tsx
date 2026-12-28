import { cleanup, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  OperationsListContent,
  OperationsListPage,
} from './page.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { API_BASE_URL } from '../../../test/mocks/handlers.ts'
import { server } from '../../../test/mocks/server.ts'

/**
 * The list of the operations of the session's beneficiary.
 *
 * A Server Component: the first read happens during the render. The
 * states are the ones the read can produce — the data, the waking shell
 * when the API goes silent, the named failure when the API refuses — and
 * the filters the URL carries are reapplied by the island.
 */

/**
 * The default period filter ("30d") compares against the wall clock and the
 * seeded operation is dated 2026-11-28: the clock is pinned inside the window
 * so the test does not rot as the calendar moves. Only the Date is faked —
 * timers stay real for the server render and the msw interception.
 */
const FIXED_NOW = new Date('2026-12-03T12:00:00Z')

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(FIXED_NOW)
})
afterEach(() => {
  server.resetHandlers()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
afterAll(() => server.close())

const t = createTranslator('pt-BR')

const URL_LIST = `${API_BASE_URL}/api/v1/portability-operations`

const readContent = async (search: string) => {
  cleanup()
  const content = await OperationsListContent({
    beneficiaryId: 'BEN-001',
    locale: 'pt-BR',
    searchParams: new URLSearchParams(search),
    t,
  })
  return render(
    <I18nProvider>
      <QueryProvider>{content}</QueryProvider>
    </I18nProvider>,
  )
}

describe('OperationsListContent', () => {
  it('lists the operations of the beneficiary the URL named', async () => {
    await readContent('')

    // The mock seeds the operation of BEN-001; the island takes over.
    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
  })

  it('applies the filters the URL carries', async () => {
    // Unknown status falls back to "all", "all" period and a search by
    // protocol: the island reapplies exactly what the address says.
    await readContent('status=banana&period=all&search=PRT-2026')

    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()

    await readContent('search=PRT-9999')

    expect(screen.queryByText('PRT-20261128-0001')).not.toBeInTheDocument()
  })

  it('draws the shell and keeps asking when the API is silent', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    await readContent('')

    expect(screen.getByText('Carregando os detalhes…')).toBeInTheDocument()
    expect(screen.queryByText('PRT-20261128-0001')).not.toBeInTheDocument()
  })

  it('names the failure when the API refuses the list', async () => {
    server.use(
      http.get(URL_LIST, () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Falha interna.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:00Z',
            path: '/api/v1/portability-operations',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    await readContent('')

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
  })
})

describe('OperationsListPage', () => {
  it('composes the shell of the screen around the content it was given', () => {
    // The page is a wiring module: it renders the shell of the screen and
    // hands the translator and the whole address to the content inside it.
    const element = OperationsListPage({
      beneficiaryId: 'BEN-001',
      locale: 'pt-BR',
      searchParams: new URLSearchParams('status=rejected'),
      t,
    })

    expect(element).not.toBeNull()
    expect(element.props.t).toBe(t)
    const content = element.props.children
    expect(content.type).toBe(OperationsListContent)
    expect(content.props.beneficiaryId).toBe('BEN-001')
    expect(content.props.searchParams.get('status')).toBe('rejected')
  })
})