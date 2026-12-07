import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { GuidedFlow } from './guided-flow.tsx'
import { createTranslator } from '../shared/i18n/server.ts'
import { SUPPORTED_LOCALES } from '../shared/i18n/locales.ts'

/**
 * The four steps of the flow.
 *
 * The rule this spec guards: the reader always sees where they are, where
 * they have been and what comes next — in the three languages, with the
 * keyboard alone, and without a single colour written outside the tokens.
 */

const t = createTranslator('pt-BR')

/** The four routes, in the order the flow runs. */
const ROUTES = ['/autorizacao', '/agenda', '/portabilidade', '/operacoes']

/** The steps of the row, as the reader sees them. */
const steps = (): HTMLElement[] => screen.getAllByRole('listitem')

/** The link of one step, by its title. */
const stepLink = (title: string): HTMLElement => screen.getByRole('link', { name: new RegExp(title) })

describe('GuidedFlow', () => {
  it('shows the four steps of the flow, in order, each with its rule', () => {
    render(<GuidedFlow t={t} currentStep={0} />)

    const items = steps()

    expect(items).toHaveLength(4)
    expect(within(items[0] as HTMLElement).getByText('Autorizar')).toBeInTheDocument()
    expect(within(items[0] as HTMLElement).getByText('O consentimento do beneficiário')).toBeInTheDocument()
    expect(within(items[1] as HTMLElement).getByText('Escolher parcelas')).toBeInTheDocument()
    expect(within(items[1] as HTMLElement).getByText('Somente as elegíveis')).toBeInTheDocument()
    expect(within(items[2] as HTMLElement).getByText('Conta de recebimento')).toBeInTheDocument()
    expect(within(items[2] as HTMLElement).getByText('Validada uma vez')).toBeInTheDocument()
    expect(within(items[3] as HTMLElement).getByText('Acompanhar')).toBeInTheDocument()
    expect(within(items[3] as HTMLElement).getByText('Até a Central confirmar')).toBeInTheDocument()
  })

  it('names the region the reader navigates by', () => {
    render(<GuidedFlow t={t} currentStep={1} />)

    expect(screen.getByRole('navigation', { name: 'Etapas da transação' })).toBeInTheDocument()
  })

  it('walks the four steps as links, one per screen of the flow', () => {
    render(<GuidedFlow t={t} currentStep={0} />)

    const links = screen.getAllByRole('link')

    expect(links.map((link) => link.getAttribute('href'))).toEqual(ROUTES)
  })

  it('highlights the step in progress and leaves the others waiting', () => {
    render(<GuidedFlow t={t} currentStep={1} />)

    const current = stepLink('Escolher parcelas')

    expect(current).toHaveAttribute('aria-current', 'step')
    expect(current.className).toContain('border-primary')

    for (const title of ['Autorizar', 'Conta de recebimento', 'Acompanhar']) {
      const other = stepLink(title)

      expect(other).not.toHaveAttribute('aria-current')
      expect(other.className).toContain('border-border-subtle')
    }

    expect(screen.getByText('Atual')).toBeInTheDocument()
    // The consent is already behind: it reads "Concluída", not "Aguardando".
    expect(screen.getAllByText('Aguardando')).toHaveLength(2)
  })

  it('marks the concluded steps with the check and the word', () => {
    render(<GuidedFlow t={t} currentStep={3} />)

    const consent = stepLink('Autorizar')

    expect(within(consent).getByText('✓')).toBeInTheDocument()
    expect(within(consent).getByText('Concluída')).toBeInTheDocument()
    expect(within(consent).queryByText('01')).not.toBeInTheDocument()

    // The check is decoration: the word next to it says the same thing.
    expect(consent.querySelector('[aria-hidden="true"]')?.textContent).toContain('✓')

    expect(screen.getByText('Atual')).toBeInTheDocument()
    expect(screen.queryByText('Aguardando')).not.toBeInTheDocument()
  })

  it('counts the step the reader is on', () => {
    const { unmount } = render(<GuidedFlow t={t} currentStep={0} />)
    expect(screen.getByText('Etapa 01 / 04')).toBeInTheDocument()
    unmount()

    render(<GuidedFlow t={t} currentStep={3} />)
    expect(screen.getByText('Etapa 04 / 04')).toBeInTheDocument()
  })

  it('keeps a step current even when the caller sends an impossible one', () => {
    const first = render(<GuidedFlow t={t} currentStep={-3} />)
    expect(stepLink('Autorizar')).toHaveAttribute('aria-current', 'step')
    first.unmount()

    render(<GuidedFlow t={t} currentStep={99} />)
    expect(stepLink('Acompanhar')).toHaveAttribute('aria-current', 'step')
    expect(stepLink('Autorizar')).not.toHaveAttribute('aria-current')
  })

  it('walks the steps with the keyboard alone', async () => {
    const user = userEvent.setup()
    render(<GuidedFlow t={t} currentStep={0} />)

    await user.tab()
    expect(document.activeElement).toBe(stepLink('Autorizar'))

    await user.tab()
    expect(document.activeElement).toBe(stepLink('Escolher parcelas'))

    await user.tab()
    expect(document.activeElement).toBe(stepLink('Conta de recebimento'))

    await user.tab()
    expect(document.activeElement).toBe(stepLink('Acompanhar'))
  })

  it('shows the focus ring on every step', () => {
    render(<GuidedFlow t={t} currentStep={1} />)

    const withoutRing = screen
      .getAllByRole('link')
      .filter((link) => !link.classList.contains('focus-visible:outline-primary'))

    expect(withoutRing).toEqual([])
  })

  it('numbers the steps the way the design does', () => {
    render(<GuidedFlow t={t} currentStep={0} />)

    const [authorize, installments, account, track] = steps()

    expect(within(authorize as HTMLElement).getByText('01')).toBeInTheDocument()
    expect(within(installments as HTMLElement).getByText('02')).toBeInTheDocument()
    expect(within(account as HTMLElement).getByText('03')).toBeInTheDocument()
    expect(within(track as HTMLElement).getByText('04')).toBeInTheDocument()
  })

  it('speaks the three languages of the platform', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const { unmount } = render(<GuidedFlow t={createTranslator(locale)} currentStep={0} />)

      expect(screen.getAllByRole('listitem')).toHaveLength(4)
      expect(screen.getAllByRole('link')).toHaveLength(4)

      unmount()
    }
  })

  it('names every step in English', () => {
    render(<GuidedFlow t={createTranslator('en')} currentStep={2} />)

    expect(screen.getByText('Receiving account')).toBeInTheDocument()
    expect(screen.getByText('Validated once')).toBeInTheDocument()
    expect(screen.getByText('Step 03 / 04')).toBeInTheDocument()
  })

  it('names every step in Spanish', () => {
    render(<GuidedFlow t={createTranslator('es')} currentStep={2} />)

    expect(screen.getByText('Cuenta de recepción')).toBeInTheDocument()
    expect(screen.getByText('Validada una vez')).toBeInTheDocument()
  })

  it('never writes a colour outside the tokens', () => {
    const { container } = render(<GuidedFlow t={t} currentStep={2} />)

    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    expect(container.innerHTML).not.toMatch(/rgba?\(/)
  })
})