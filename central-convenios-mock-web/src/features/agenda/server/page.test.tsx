import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { AgendaContent, AgendaPage, AgendaWaking, readAgenda } from './page.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { API_BASE_URL } from '../../../test/mocks/handlers.ts'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  vi.unstubAllGlobals()
})
afterAll(() => server.close())

const t = createTranslator('pt-BR')

const renderAgenda = async (beneficiaryId: string) => {
  const content = await AgendaContent({ beneficiaryId, locale: 'pt-BR', t })
  return render(<I18nProvider>{content}</I18nProvider>)
}

describe('AgendaContent', () => {
  it('shows the installments of the beneficiary', async () => {
    await renderAgenda('BEN-001')

    expect(screen.getByText('PAR-001')).toBeInTheDocument()
    expect(screen.getByText('PAR-002')).toBeInTheDocument()
  })

  it('shows the empty state when the beneficiary has no installment', async () => {
    await renderAgenda('BEN-EMPTY')

    expect(screen.getByText('Nenhuma parcela elegível na agenda.')).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('asks for the consent when the API refuses the agenda', async () => {
    await renderAgenda('BEN-FORBIDDEN')

    expect(screen.getByText('Autorize o convênio para continuar.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Autorizar convênio' })).toHaveAttribute(
      'href',
      '/autorizacao',
    )
  })

  it('says when the Central does not know the beneficiary', async () => {
    await renderAgenda('BEN-UNKNOWN')

    expect(screen.getByText('A Central não conhece este beneficiário.')).toBeInTheDocument()
  })

  it('says when the beneficiary has no consent and offers the way back', async () => {
    server.use(
      http.get('http://localhost:8080/api/v1/beneficiaries/:beneficiaryId/agenda', () =>
        HttpResponse.json(
          {
            code: 'AUTHORIZATION_NOT_FOUND',
            message: 'Não há autorização registrada para o beneficiário informado.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:00Z',
            path: '/api/v1/beneficiaries/BEN-001/agenda',
            details: [],
          },
          { status: 404 },
        ),
      ),
    )

    await renderAgenda('BEN-001')

    // A missing consent is the same state as a refused one: the quiet
    // unknown, not an error. The catalog of the interface names the state
    // (the message of the server is only the fallback), and no retry is
    // offered — the reader is simply told the beneficiary has no consent.
    expect(screen.getByText('Beneficiário')).toBeInTheDocument()
    expect(screen.getByText('Este beneficiário não tem consentimento registrado.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Autorizar convênio' })).not.toBeInTheDocument()
  })

  it('offers the retry when the query fails', async () => {
    server.use(
      http.get('http://localhost:8080/api/v1/beneficiaries/:beneficiaryId/agenda', () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Falha interna.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:00Z',
            path: '/api/v1/beneficiaries/BEN-001/agenda',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    await renderAgenda('BEN-001')

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tentar de novo' })).toHaveAttribute(
      'href',
      '/agenda?beneficiaryId=BEN-001',
    )
  })

  it('keeps the shell when the API cannot be reached at all', async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries/:beneficiaryId/agenda`, () =>
        HttpResponse.error(),
      ),
    )

    await renderAgenda('BEN-001')

    // A service that does not answer at all is a sleeping service, not a
    // broken one: the shell stays and the browser keeps asking.
    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toBeInTheDocument()
  })

  it('asks the API in the language of the reader', async () => {
    let acceptLanguage: string | null = null

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET') {
        acceptLanguage = request.headers.get('accept-language')
      }
    })

    await AgendaContent({ beneficiaryId: 'BEN-001', locale: 'es', t })

    expect(acceptLanguage).toBe('es')
  })

  it('draws the shell and keeps asking when the API is silent', async () => {
    // The services are asleep: a request that is never answered until the
    // budget runs out — the wake of a cold service, not a broken one.
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    await renderAgenda('BEN-001')

    // The shell is complete and announces the waking state; the island keeps
    // asking every two seconds until the services answer.
    expect(screen.getByRole('status')).toHaveTextContent('Despertando')
    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Parcelas do beneficiário' })).not.toBeInTheDocument()
  })
})

describe('readAgenda', () => {
  it('reads the installments when the API answers inside the budget', async () => {
    const read = await readAgenda('BEN-001', 'pt-BR')

    expect(read.kind).toBe('ready')
    if (read.kind !== 'ready') {
      return
    }
    expect(read.beneficiaryId).toBe('BEN-001')
    expect(read.installments).toHaveLength(3)
  })

  it('gives up on the waking state when the API outgrows the budget', async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries/:beneficiaryId/agenda`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
        return HttpResponse.json({ beneficiaryId: 'BEN-001', installments: [] })
      }),
    )

    // The budget of the screen is three seconds; the test asks for a smaller
    // one so the same decision is proven without waiting three seconds.
    const read = await readAgenda('BEN-001', 'pt-BR', 20)

    expect(read.kind).toBe('waking')
  })

  it('names the failure when the API answers with an error', async () => {
    const read = await readAgenda('BEN-FORBIDDEN', 'pt-BR')

    expect(read.kind).toBe('failure')
    if (read.kind !== 'failure') {
      return
    }
    expect(read.failure.code).toBe('AUTHORIZATION_REQUIRED')
  })
})

describe('AgendaPage', () => {
  it('composes the shell of the screen around the content it was given', () => {
    // The page is a wiring module: it renders the shell of the agenda and
    // hands the beneficiary, the language and the translator inside it.
    const element = AgendaPage({ beneficiaryId: 'BEN-001', locale: 'es', t })

    expect(element).not.toBeNull()
    expect(element.props.t).toBe(t)
    const content = element.props.children
    expect(content.type).toBe(AgendaContent)
    expect(content.props.beneficiaryId).toBe('BEN-001')
    expect(content.props.locale).toBe('es')
  })
})

describe('AgendaWaking', () => {
  it('shows the waking shell and keeps the island asking for the agenda', () => {
    render(
      <I18nProvider>
        <AgendaWaking t={t} beneficiaryId='BEN-001' locale='pt-BR' />
      </I18nProvider>,
    )

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Despertando')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Os serviços estavam dormindo e estão acordando. A agenda aparece assim que a conexão voltar.',
      ),
    ).toBeInTheDocument()
    // The island polls while the services wake: the shell says it, and the
    // shape of the data holds the place until the API answers.
    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toBeInTheDocument()
  })
})