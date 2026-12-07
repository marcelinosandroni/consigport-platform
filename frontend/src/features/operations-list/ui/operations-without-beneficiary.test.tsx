import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { OperationsWithoutBeneficiary } from './operations-without-beneficiary.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'

/**
 * My operations without a beneficiary in the session: the screen does not
 * show an empty list by mistake — it asks for the beneficiary and offers
 * the way back to the search.
 */

const t = createTranslator('pt-BR')

describe('OperationsWithoutBeneficiary', () => {
  it('asks for the beneficiary and offers the way back to the search', () => {
    render(
      <I18nProvider>
        <OperationsWithoutBeneficiary t={t} />
      </I18nProvider>,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Minhas operações' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Selecione um beneficiário para ver as operações')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buscar outro beneficiário' })).toHaveAttribute('href', '/')
  })
})