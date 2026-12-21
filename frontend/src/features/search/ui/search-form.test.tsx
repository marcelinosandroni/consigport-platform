import { render, screen, waitFor, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'

import { SearchForm } from './search-form.tsx'
import { getSessionBeneficiary } from '../session-beneficiary.ts'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
import { server } from '../../../test/mocks/server.ts'
import { API_BASE_URL } from '../../../test/mocks/handlers.ts'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  vi.unstubAllGlobals()
  window.sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterAll(() => server.close())

const renderSearch = () =>
  render(
    <I18nProvider>
      <QueryProvider>
        <SearchForm />
      </QueryProvider>
    </I18nProvider>,
  )

/** waitFor with a longer timeout: React 19 flushes state updates triggered
 * from timers (the 300 ms search debounce) outside of act, which can take
 * roughly a second. The helper keeps assertions readable while giving the
 * flush window it needs. */
const waitForAsync = (cb: () => void) => waitFor(cb, { timeout: 5000 })

describe('SearchForm', () => {
  it('shows the field, the placeholder and the advanced search button', () => {
    renderSearch()
    expect(screen.getByLabelText('Buscar beneficiário')).toBeInTheDocument()
    expect(screen.getByLabelText('Buscar beneficiário')).toHaveAttribute(
      'placeholder',
      'Código, CPF ou nome',
    )
    expect(screen.getByRole('button', { name: 'Pesquisa avançada' })).toBeInTheDocument()
  })

  it('lists BEN-001 when typing 001, with the CPF masked and never raw', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')

    await waitForAsync(() => {
      expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    })

    const row = screen.getByRole('option', {
      name: 'Ana Souza (BEN-001)',
    })
    expect(row).toBeInTheDocument()
    expect(screen.getByText(/\*\*\*\.456\.789-\*\*/)).toBeInTheDocument()
    expect(screen.queryByText('12345678901')).not.toBeInTheDocument()
    expect(screen.getByText('AGR-001')).toBeInTheDocument()
  })

  it('shows no results below two characters', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '0')

    await waitForAsync(() => {
      expect(screen.queryByRole('option')).not.toBeInTheDocument()
    })
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument()
  })

  it('navigates to the authorization of the selected beneficiary with the keyboard only', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')
    await waitForAsync(() => {
      expect(screen.getByRole('option')).toBeInTheDocument()
    })

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')

    await waitForAsync(() => {
      expect(window.location.pathname).toBe('/autorizacao')
      expect(window.location.search).toBe('?beneficiaryId=BEN-001')
    })
    expect(getSessionBeneficiary()).toBe('BEN-001')
  })

  it('does not duplicate history when the same beneficiary is re-selected', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')
    await waitForAsync(() => {
      expect(screen.getByRole('option')).toBeInTheDocument()
    })

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')
    await waitForAsync(() => {
      expect(window.location.search).toBe('?beneficiaryId=BEN-001')
    })
    const firstLength = window.history.length

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')
    await waitForAsync(() => {
      expect(window.location.search).toBe('?beneficiaryId=BEN-001')
    })
    expect(window.history.length).toBe(firstLength)
  })

  it('closes the list with Escape and does not navigate', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')
    await waitForAsync(() => {
      expect(screen.getByRole('option')).toBeInTheDocument()
    })

    await user.keyboard('{Escape}')
    await act(async () => {})
    await user.keyboard('{Enter}')

    expect(window.location.pathname).not.toBe('/autorizacao')
    expect(getSessionBeneficiary()).toBeNull()
  })

  it('shows the empty state when nothing matches', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, 'ZZZ')

    await waitForAsync(() => {
      expect(screen.getByText('Nenhum beneficiário encontrado')).toBeInTheDocument()
    })
  })

  it('opens the advanced modal and searches by code', async () => {
    const user = userEvent.setup()
    renderSearch()

    await user.click(screen.getByRole('button', { name: 'Pesquisa avançada' }))
    await waitForAsync(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    await user.type(screen.getByLabelText('Código do beneficiário'), 'BEN-001')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Pesquisar' }))
    })
    await waitForAsync(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    await waitForAsync(() => {
      expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    })
  })

  it('filters the advanced search by active authorization only', async () => {
    const user = userEvent.setup()
    renderSearch()

    await user.click(screen.getByRole('button', { name: 'Pesquisa avançada' }))
    await waitForAsync(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    await act(async () => {
      await user.click(screen.getByLabelText('Apenas com autorização ativa'))
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Pesquisar' }))
    })
    await waitForAsync(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    await waitForAsync(() => {
      expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    })
    await waitForAsync(() => {
      expect(screen.getByText('Luiz Mendes')).toBeInTheDocument()
    })
    expect(screen.queryByText('Carlos Reis')).not.toBeInTheDocument()
    expect(screen.queryByText('Marina Alves')).not.toBeInTheDocument()
  })

  it('shows the error state and retries when the API fails', async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries`, () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Não foi possível processar a requisição.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:00Z',
            path: '/api/v1/beneficiaries',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')

    await waitForAsync(() => {
      expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
    })
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries`, () =>
        HttpResponse.json({
          items: [
            {
              beneficiaryId: 'BEN-001',
              name: 'Ana Souza',
              cpfMasked: '***.456.789-**',
              agreementId: 'AGR-001',
              activeAuthorization: true,
              openInstallments: 3,
            },
          ],
          page: 0,
          size: 20,
          totalElements: 1,
          totalPages: 1,
        }),
      ),
    )
    await waitForAsync(() => {
      expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    })
  })

  it('walks the list with the arrow keys and comes back with the Up key', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')
    await waitForAsync(() => {
      expect(screen.getByRole('option')).toBeInTheDocument()
    })

    // From nothing, Down marks the first row and Up leaves nothing marked.
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('option', { selected: true })).toHaveAccessibleName(
      'Ana Souza (BEN-001)',
    )
    await user.keyboard('{ArrowUp}')
    expect(screen.queryByRole('option', { selected: true })).not.toBeInTheDocument()

    // Down marks the first row again: the walk continues from nothing.
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('option', { selected: true })).toHaveAccessibleName(
      'Ana Souza (BEN-001)',
    )
  })

  it('does not navigate when Enter comes with nothing marked', async () => {
    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')
    await waitForAsync(() => {
      expect(screen.getByRole('option')).toBeInTheDocument()
    })

    await user.keyboard('{Enter}')

    // Nothing was chosen: no navigation and no session beneficiary.
    expect(window.location.pathname).not.toBe('/autorizacao')
    expect(getSessionBeneficiary()).toBeNull()
  })

  it('keeps the mark on the last row when the list ends', async () => {
    const twenty = Array.from({ length: 20 }, (_, index) => ({
      beneficiaryId: `BEN-${String(index + 1).padStart(3, '0')}`,
      name: `Beneficiário ${index + 1}`,
      cpfMasked: '***.456.789-**',
      agreementId: 'AGR-001',
      activeAuthorization: true,
      openInstallments: 1,
    }))

    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries`, () =>
        HttpResponse.json({
          items: twenty,
          page: 0,
          size: 20,
          totalElements: 20,
          totalPages: 1,
        }),
      ),
    )

    const user = userEvent.setup()
    renderSearch()
    await user.type(screen.getByLabelText('Buscar beneficiário'), '001')
    await waitForAsync(() => {
      expect(screen.getAllByRole('option')).toHaveLength(20)
    })

    for (let step = 0; step < 25; step += 1) {
      await user.keyboard('{ArrowDown}')
    }

    // The walk stops at the last row: it does not wrap around or fall off.
    expect(screen.getByRole('option', { selected: true })).toHaveAccessibleName(
      'Beneficiário 20 (BEN-020)',
    )
  })

  it('keeps asking while the services are asleep', async () => {
    // The platform answers its boot page while the service is still
    // coming up: a body that is not the contract is not an answer, so the
    // reader is told the data is on its way, not an error.
    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries`, () =>
        new Response('<html>service is starting</html>', { status: 504 }),
      ),
    )

    const user = userEvent.setup()
    renderSearch()
    await user.type(screen.getByLabelText('Buscar beneficiário'), '001')

    await waitForAsync(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Os dados chegam assim que os serviços acordam.',
      )
    })
  })

  it('warns when the page is full', async () => {
    const twenty = Array.from({ length: 20 }, (_, index) => ({
      beneficiaryId: `BEN-${String(index + 1).padStart(3, '0')}`,
      name: `Beneficiário ${index + 1}`,
      cpfMasked: '***.456.789-**',
      agreementId: 'AGR-001',
      activeAuthorization: true,
      openInstallments: 1,
    }))

    server.use(
      http.get(`${API_BASE_URL}/api/v1/beneficiaries`, () =>
        HttpResponse.json({
          items: twenty,
          page: 0,
          size: 20,
          totalElements: 20,
          totalPages: 1,
        }),
      ),
    )

    const user = userEvent.setup()
    renderSearch()
    const input = screen.getByLabelText('Buscar beneficiário')
    await user.type(input, '001')

    await waitForAsync(() => {
      expect(
        screen.getByText('Mostrando até 20 resultados — refine a busca'),
      ).toBeInTheDocument()
    })
  })
})
