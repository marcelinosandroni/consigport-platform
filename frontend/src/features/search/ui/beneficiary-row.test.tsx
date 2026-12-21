import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BeneficiaryRow } from './beneficiary-row.tsx'

/**
 * One row of the typeahead: name, code, masked CPF and the agreement — the
 * CPF masked and never raw. A click on the row hands the code back; the
 * active row says so for the assistive technology.
 */

const beneficiary = {
  beneficiaryId: 'BEN-001',
  name: 'Ana Souza',
  cpfMasked: '***.456.789-**',
  agreementId: 'AGR-001',
  activeAuthorization: true,
  openInstallments: 3,
}

describe('BeneficiaryRow', () => {
  it('shows the masked CPF and never the raw one', () => {
    render(
      <ul>
        <BeneficiaryRow beneficiary={beneficiary} active={false} onSelect={() => {}} />
      </ul>,
    )

    const row = screen.getByRole('option', { name: 'Ana Souza (BEN-001)' })
    expect(row).toHaveAttribute('aria-selected', 'false')
    // O CPF mascarado divide a linha de metadados com o código; o bruto não
    // aparece em nenhum nó do documento.
    expect(screen.getByText(/\*\*\*\.456\.789-\*\*/)).toBeInTheDocument()
    expect(screen.queryByText('12345678901')).not.toBeInTheDocument()
    expect(screen.getByText('AGR-001')).toBeInTheDocument()
  })

  it('marks the active row for the assistive technology', () => {
    render(
      <ul>
        <BeneficiaryRow beneficiary={beneficiary} active onSelect={() => {}} />
      </ul>,
    )

    expect(screen.getByRole('option')).toHaveAttribute('aria-selected', 'true')
  })

  it('hands the code of the clicked row back', () => {
    const onSelect = vi.fn()
    render(
      <ul>
        <BeneficiaryRow beneficiary={beneficiary} active={false} onSelect={onSelect} />
      </ul>,
    )

    fireEvent.click(screen.getByRole('option'))

    expect(onSelect).toHaveBeenCalledWith('BEN-001')
  })
})