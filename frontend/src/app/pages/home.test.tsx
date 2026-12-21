import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { server } from '../../test/mocks/server.ts'

import { HomePage } from './home.tsx'
import { resolveRoute } from '../router.tsx'
import { createTranslator } from '../../shared/i18n/server.ts'
import { SUPPORTED_LOCALES } from '../../shared/i18n/locales.ts'
import { search as searchPtBR } from '../../shared/i18n/messages/pt-BR/search.ts'
import { search as searchEn } from '../../shared/i18n/messages/en/search.ts'
import { search as searchEs } from '../../shared/i18n/messages/es/search.ts'

/**
 * The single door of the platform.
 *
 * The rule this spec guards: one action, three guarantees stated in plain
 * language, no invented number — and the state of the system shown where
 * someone else's detector can plug in, never invented here.
 */

const t = createTranslator('pt-BR')

const renderHome = () => render(<HomePage t={t} />)

/** The anchors of the page, the way the reader reaches them. */
const links = (container: HTMLElement): HTMLAnchorElement[] =>
  Array.from(container.querySelectorAll<HTMLAnchorElement>('a'))

describe('HomePage', () => {
  it('opens with the approved message', () => {
    renderHome()

    expect(screen.getByText('Portabilidade de crédito')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Do consentimento à conclusão, sem papelada.',
    )
    expect(
      screen.getByText(
        'O titular autoriza uma vez, escolhe as parcelas elegíveis e acompanha cada etapa até a Central confirmar. Tudo fica registrado em trilha imutável.',
      ),
    ).toBeInTheDocument()
  })

  it('offers one primary action, and it is the portability', () => {
    const { container } = renderHome()

    const primary = links(container).filter((link) => link.classList.contains('bg-primary'))

    expect(primary).toHaveLength(1)
    expect(primary[0]).toHaveAttribute('href', '/busca')
    expect(primary[0]).toHaveAccessibleName(searchPtBR['landing.cta'])
  })

  it('offers the quiet second action to the steps, not to another door', () => {
    renderHome()

    const how = screen.getByRole('link', { name: /Ver como funciona/ })

    expect(how).toHaveAttribute('href', '#etapas')
    expect(how.classList.contains('bg-primary')).toBe(false)
  })

  it('names the target the second action points at', () => {
    const { container } = renderHome()

    expect(container.querySelector('#etapas')).not.toBeNull()
  })

  it('states the three guarantees, in plain language and without a number', () => {
    renderHome()

    const titles = ['Consentimento', 'Idempotência', 'Trilha imutável']

    for (const title of titles) {
      expect(screen.getByText(title)).toBeInTheDocument()
    }

    const bodies = [
      'Nada é consultado sem o opt-in do titular, registrado com data.',
      'Reenviar a operação não duplica: a chave protege o envio.',
      'Cada transição fica em auditoria, sem edição ou exclusão.',
    ]

    for (const body of bodies) {
      // A guarantee is a sentence, never a count: no digit and no percentage
      // in the text the reader has to believe.
      expect(body).not.toMatch(/\d/)
      expect(screen.getByText(body)).toBeInTheDocument()
    }
  })

  it('invents no metric outside the block marked as demonstration', () => {
    const { container } = renderHome()

    // A landing não afirma número que não consegue provar. A única exceção é
    // o cartão de vitrine da operação, que carrega `data-demo` e diz, nele
    // mesmo, que os valores são de referência.
    const demo = container.querySelector('[data-demo="true"]')
    expect(demo).not.toBeNull()

    const copy = container.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[data-demo="true"]').forEach((node) => node.remove())

    expect(copy.textContent).not.toContain('%')
  })

  it('shows the flow, with the consent as the step in progress', () => {
    renderHome()

    const stepper = screen.getByRole('navigation', { name: 'Etapas da transação' })
    const current = within(stepper).getByRole('link', { name: /Autorizar/ })

    expect(current).toHaveAttribute('aria-current', 'step')
    expect(within(stepper).getAllByRole('listitem')).toHaveLength(4)
  })

  it('states the rule of the system state when nobody watches the Central', () => {
    renderHome()

    expect(screen.getByText('Estado do sistema')).toBeInTheDocument()
    expect(
      screen.getByText(
        'A Central de Convênios é consultada em cada operação. Se ela estiver despertando, o aviso com o tempo estimado aparece aqui.',
      ),
    ).toBeInTheDocument()
  })

  it('gives the state of the system to whoever owns the wake detector', () => {
    render(
      <HomePage
        t={t}
        systemState={<p>A Central de Convênios está despertando. Faltam 20 segundos.</p>}
      />,
    )

    expect(
      screen.getByText('A Central de Convênios está despertando. Faltam 20 segundos.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'A Central de Convênios é consultada em cada operação. Se ela estiver despertando, o aviso com o tempo estimado aparece aqui.',
      ),
    ).not.toBeInTheDocument()
  })

  it('reaches the primary action with the keyboard first', async () => {
    const user = userEvent.setup()
    const { container } = renderHome()

    await user.tab()

    const active = document.activeElement

    expect(active).toBeInstanceOf(HTMLAnchorElement)
    expect(active).toHaveAccessibleName(searchPtBR['landing.cta'])
    expect(links(container).indexOf(active as HTMLAnchorElement)).toBe(0)
  })

  it('keeps every control of the page reachable and visible to the keyboard', () => {
    const { container } = renderHome()

    const withoutRing = links(container).filter(
      (link) => !link.classList.contains('focus-visible:outline-primary'),
    )
    const withoutHeight = links(container).filter(
      (link) => !Array.from(link.classList).includes('min-h-11'),
    )

    expect(withoutRing).toEqual([])
    expect(withoutHeight).toEqual([])
  })

  it('renders through the router, in the three languages', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const { unmount } = render(resolveRoute(new URL('/', 'http://localhost'), locale))

      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
      expect(screen.getAllByRole('listitem')).toHaveLength(4)

      unmount()
    }
  })

  it('renders the home of English and Spanish with the same action', () => {
    const en = render(resolveRoute(new URL('/', 'http://localhost'), 'en'))
    expect(screen.getByRole('link', { name: searchEn['landing.cta'] })).toHaveAttribute(
      'href',
      '/busca',
    )
    en.unmount()

    render(resolveRoute(new URL('/', 'http://localhost'), 'es'))
    expect(screen.getByRole('link', { name: searchEs['landing.cta'] })).toHaveAttribute(
      'href',
      '/busca',
    )
  })
})

/**
 * The landing page is static: nothing is asked of the API while the
 * services sleep, and the screen is complete anyway.
 *
 * The proof is the silence: the fake API refuses every request it does
 * not know, and this render makes none — the guarantee the wake UX of the
 * shell depends on.
 */
describe('HomePage (static guarantee)', () => {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('asks nothing of the API', async () => {
    let requests = 0
    server.events.on('request:start', () => {
      requests += 1
    })

    renderHome()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Do consentimento à conclusão, sem papelada.',
    )
    expect(links(document.body).some((a) => a.getAttribute('href') === '/busca')).toBe(true)
    expect(requests).toBe(0)
  })
})
