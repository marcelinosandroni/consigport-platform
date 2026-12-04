import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { PortabilityContent } from './page.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const t = createTranslator('pt-BR')

/**
 * The request of a selection the URL carried.
 *
 * The page reads the agenda on the server: the summary shows the amounts the
 * Central answered with — the very numbers the operation will total — and
 * never a value the contract did not publish.
 */
const renderPortability = async (installmentIds: readonly string[], beneficiaryId = 'BEN-001') => {
  const content = await PortabilityContent({
    beneficiaryId,
    agreementId: 'AGR-001',
    installmentIds,
    locale: 'pt-BR',
    t,
  })
  return render(<I18nProvider>{content}</I18nProvider>)
}

describe('PortabilityContent', () => {
  it('shows the selected installments as chips with the total', async () => {
    await renderPortability(['PAR-001', 'PAR-002'])

    expect(screen.getByText('PAR-001 · AGR-001')).toBeInTheDocument()
    expect(screen.getByText('PAR-002 · AGR-001')).toBeInTheDocument()
    // The amounts are the agenda's, and the total is their exact sum.
    expect(screen.getByText('R$ 450,00 · 5 de dez. de 2026')).toBeInTheDocument()
    expect(screen.getByText('R$ 300,00 · 5 de jan. de 2027')).toBeInTheDocument()
    // The total is the sum of the selected installments, shown in the
    // selection summary and echoed in the simulator's comparison table.
    expect(screen.getAllByText('R$ 750,00')).toHaveLength(2)
    expect(screen.getByText('/mês')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Alterar parcelas' })).toHaveAttribute(
      'href',
      '/agenda?beneficiaryId=BEN-001',
    )
    // The form is there, under the summary.
    expect(screen.getByLabelText('Banco')).toBeInTheDocument()
  })

  it('says when a selected installment is no longer in the agenda', async () => {
    await renderPortability(['PAR-999'])

    expect(
      screen.getByText('Uma ou mais parcelas selecionadas não estão mais na sua agenda.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Escolher parcelas' })).toHaveAttribute(
      'href',
      '/agenda?beneficiaryId=BEN-001',
    )
    expect(screen.queryByLabelText('Banco')).not.toBeInTheDocument()
  })

  it('asks for the consent when the API refuses the agenda', async () => {
    await renderPortability(['PAR-001'], 'BEN-FORBIDDEN')

    expect(screen.getByText('Autorize o convênio para continuar.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Autorizar convênio' })).toHaveAttribute(
      'href',
      '/autorizacao',
    )
  })

  it('says when the Central does not know the beneficiary', async () => {
    await renderPortability(['PAR-001'], 'BEN-UNKNOWN')

    expect(screen.getByText('A Central não conhece este beneficiário.')).toBeInTheDocument()
  })

  it('offers the retry when the agenda cannot be read', async () => {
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

    await renderPortability(['PAR-001', 'PAR-002'])

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tentar de novo' })).toHaveAttribute(
      'href',
      '/portabilidade?beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-001%2CPAR-002',
    )
  })

  it('asks the API in the language of the reader', async () => {
    let acceptLanguage: string | null = null

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET') {
        acceptLanguage = request.headers.get('accept-language')
      }
    })

    await PortabilityContent({
      beneficiaryId: 'BEN-001',
      agreementId: 'AGR-001',
      installmentIds: ['PAR-001'],
      locale: 'es',
      t,
    })

    expect(acceptLanguage).toBe('es')
  })
})