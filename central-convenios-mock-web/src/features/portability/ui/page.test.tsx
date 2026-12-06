import { render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  PortabilityClientContent,
  PortabilityPage,
  PortabilityWithoutSelection,
} from './page.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { API_BASE_URL } from '../../../test/mocks/handlers.ts'
import { server } from '../../../test/mocks/server.ts'

/**
 * The portability screen the URL names.
 *
 * The selection travels in the address: the beneficiary, the agreement and
 * the installments. Without any of them the screen says so instead of
 * asking the API; with them it reads the agenda, marks the installments
 * that are no longer there and hands the selection to the form.
 */

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  window.history.replaceState(null, '', '/')
})
afterAll(() => server.close())

const t = createTranslator('pt-BR')

const URL_AGENDA = `${API_BASE_URL}/api/v1/beneficiaries/BEN-001/agenda`

const renderContent = () =>
  render(
    <I18nProvider>
      <PortabilityClientContent t={t} />
    </I18nProvider>,
  )

const openWith = (search: string) => {
  window.history.replaceState(null, '', `/portabilidade?${search}`)
}

describe('PortabilityClientContent', () => {
  it('says the selection is on its way while the agenda is read', () => {
    openWith('beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-001,PAR-002')

    renderContent()

    // The loading state carries the label of the selection screen.
    expect(screen.getByText('Seleção')).toBeInTheDocument()
  })

  it('asks for the selection when the URL carries none', () => {
    openWith('')

    renderContent()

    expect(screen.getByText('Parâmetros ausentes')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enviar operação' })).not.toBeInTheDocument()
  })

  it('asks for the agreement when the URL names none', () => {
    openWith('beneficiaryId=BEN-001&installments=PAR-001,PAR-002')

    renderContent()

    // A selection without the agreement it belongs to is not a selection.
    expect(screen.getByText('Parâmetros ausentes')).toBeInTheDocument()
  })

  it('shows the selected installments and hands them to the form', async () => {
    openWith('beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-001,PAR-002')

    renderContent()

    // The agenda of BEN-001 is read and the two chosen parcels are on screen.
    await waitFor(() => {
      expect(screen.getByText('Parcelas selecionadas')).toBeInTheDocument()
    })
    expect(screen.getByText(/R\$\s*450,00/)).toBeInTheDocument()
    // The receiving-account form is the next step, with the simulator inside it.
    expect(screen.getByLabelText('Banco')).toBeInTheDocument()
    expect(screen.getByText('Simulador de economia')).toBeInTheDocument()
  })

  it('marks the installments that are no longer in the agenda', async () => {
    openWith('beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-404,PAR-405')

    renderContent()

    await waitFor(() => {
      expect(
        screen.getByText('Uma ou mais parcelas selecionadas não estão mais na sua agenda.'),
      ).toBeInTheDocument()
    })
    expect(screen.queryByText(/R\$\s*450,00/)).not.toBeInTheDocument()
  })

  it('names what the API said when the agenda is refused', async () => {
    server.use(
      http.get(URL_AGENDA, () =>
        HttpResponse.json(
          {
            code: 'AUTHORIZATION_REQUIRED',
            message: 'O beneficiário informado não tem consentimento registrado.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:00Z',
            path: URL_AGENDA,
            details: [],
          },
          { status: 403 },
        ),
      ),
    )

    openWith('beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-001,PAR-002')

    renderContent()

    await waitFor(() => {
      expect(
        screen.getByText('O beneficiário informado não tem consentimento registrado.'),
      ).toBeInTheDocument()
    })
  })

  it('says the read failed when the API could not be reached at all', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    openWith('beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-001,PAR-002')

    renderContent()

    await waitFor(() => {
      expect(screen.getByText('fetch failed')).toBeInTheDocument()
    })
  })
})

describe('PortabilityPage', () => {
  it('draws the screen once, with the content the URL names', () => {
    render(<PortabilityPage />)

    // One shell only: the title is drawn once, not once per layer.
    expect(
      screen.getAllByRole('heading', { level: 1, name: 'Solicitar portabilidade' }),
    ).toHaveLength(1)
    // Without a selection in the URL the content says so.
    expect(screen.getByText('Parâmetros ausentes')).toBeInTheDocument()
  })
})

describe('PortabilityWithoutSelection', () => {
  it('offers the way back to the agenda when the URL names nothing', () => {
    render(<PortabilityWithoutSelection />)

    expect(screen.getByText('Nenhuma parcela selecionada. Escolha as parcelas na agenda.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Escolher parcelas' })).toHaveAttribute(
      'href',
      '/agenda',
    )
  })
})