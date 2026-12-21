import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { AgendaWithoutBeneficiary } from './agenda-without-beneficiary.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The agenda without a beneficiary in the URL: the screen asks for one
 * instead of showing an empty table by mistake — and the select carries
 * the reader straight to the agenda of the beneficiary they pick.
 */

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('AgendaWithoutBeneficiary', () => {
  it('asks for the beneficiary and names the way to the consent', () => {
    render(
      <I18nProvider>
        <AgendaWithoutBeneficiary />
      </I18nProvider>,
    )

    expect(screen.getByText('Informe o beneficiário para ver a agenda.')).toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar beneficiário')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Autorizar convênio' })).toHaveAttribute(
      'href',
      '/autorizacao',
    )
  })

  it('carries the reader to the agenda of the beneficiary they pick', () => {
    render(
      <I18nProvider>
        <AgendaWithoutBeneficiary />
      </I18nProvider>,
    )

    fireEvent.change(screen.getByLabelText('Selecionar beneficiário'), {
      target: { value: 'BEN-001' },
    })

    expect(window.location.pathname).toBe('/agenda')
    expect(window.location.search).toBe('?beneficiaryId=BEN-001')
  })

  it('stays put when the select is cleared', () => {
    render(
      <I18nProvider>
        <AgendaWithoutBeneficiary />
      </I18nProvider>,
    )

    fireEvent.change(screen.getByLabelText('Selecionar beneficiário'), {
      target: { value: '' },
    })

    // The placeholder is not a beneficiary: nothing happens.
    expect(window.location.pathname).toBe('/')
    expect(window.location.search).toBe('')
  })
})