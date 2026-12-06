import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { AuditWithoutOperation } from './audit-without-operation.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The audit trail without an operation in the URL: the screen asks for
 * one instead of showing an empty trail — and the select carries the
 * reader straight to the trail of the operation they pick.
 */

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('AuditWithoutOperation', () => {
  it('asks for the operation and offers the way to a new portability', () => {
    render(
      <I18nProvider>
        <AuditWithoutOperation />
      </I18nProvider>,
    )

    expect(screen.getByText('Informe a operação para ver a trilha de auditoria.')).toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar operação')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Solicitar portabilidade' })).toHaveAttribute(
      'href',
      '/portabilidade',
    )
  })

  it('carries the reader to the trail of the operation they pick', () => {
    render(
      <I18nProvider>
        <AuditWithoutOperation />
      </I18nProvider>,
    )

    fireEvent.change(screen.getByLabelText('Selecionar operação'), {
      target: { value: 'PRT-20261123-0001' },
    })

    expect(window.location.pathname).toBe('/auditoria')
    expect(window.location.search).toBe('?operationId=PRT-20261123-0001')
  })

  it('stays put when the select is cleared', () => {
    render(
      <I18nProvider>
        <AuditWithoutOperation />
      </I18nProvider>,
    )

    fireEvent.change(screen.getByLabelText('Selecionar operação'), {
      target: { value: '' },
    })

    expect(window.location.pathname).toBe('/')
    expect(window.location.search).toBe('')
  })
})