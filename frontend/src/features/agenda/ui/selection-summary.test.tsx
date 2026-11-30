import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { SelectionSummary } from './selection-summary.tsx'
import type { AgendaInstallment } from './installment-table.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { formatMoney } from '../../../shared/format/money.ts'

const parcela = (installmentId: string, amount: number): AgendaInstallment => ({
  installmentId,
  agreementId: 'AGR-001',
  amount,
  discountDate: '2026-12-05',
  status: 'OPEN',
})

const renderSummary = (
  selected: readonly AgendaInstallment[],
  props: Partial<{ onClear: () => void; onContinue: () => void }> = {},
) => {
  const onClear = props.onClear ?? vi.fn()
  const onContinue = props.onContinue ?? vi.fn()
  render(
    <I18nProvider>
      <SelectionSummary
        selected={selected}
        totalLabel={formatMoney(
          selected.reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100,
          'pt-BR',
        )}
        onClear={onClear}
        onContinue={onContinue}
      />
    </I18nProvider>,
  )
  return { onClear, onContinue }
}

describe('SelectionSummary', () => {
  it('says that nothing is selected yet', () => {
    renderSummary([])

    expect(screen.getByText('Resumo da seleção')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma parcela selecionada.')).toBeInTheDocument()
    expect(screen.getByText('R$ 0,00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar para a portabilidade' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Limpar seleção' })).toBeDisabled()
  })

  it('names the chosen installment, its agreement and its due date', () => {
    renderSummary([parcela('PAR-001', 450)])

    expect(screen.getByText('1 parcela selecionada')).toBeInTheDocument()
    expect(screen.getByText('R$ 450,00')).toBeInTheDocument()
    expect(screen.getByText('PAR-001 (R$ 450,00)')).toBeInTheDocument()
    expect(screen.getByText('AGR-001')).toBeInTheDocument()
    expect(screen.getByText('5 de dez. de 2026')).toBeInTheDocument()
  })

  it('counts the rest when more than one installment is chosen', () => {
    renderSummary([parcela('PAR-001', 450), parcela('PAR-002', 300)])

    expect(screen.getByText('2 parcelas selecionadas')).toBeInTheDocument()
    expect(screen.getByText('R$ 750,00')).toBeInTheDocument()
    expect(screen.getByText('PAR-001 +1')).toBeInTheDocument()
  })

  it('warns that nothing is written before the CIP confirms', () => {
    renderSummary([parcela('PAR-001', 450)])

    expect(
      screen.getByText('Nenhuma alteração é gravada na folha antes da confirmação da CIP.'),
    ).toBeInTheDocument()
  })

  it('hands the choice to the next step', async () => {
    const user = userEvent.setup()
    const { onClear, onContinue } = renderSummary([parcela('PAR-001', 450)])

    await user.click(screen.getByRole('button', { name: 'Continuar para a portabilidade' }))
    expect(onContinue).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Limpar seleção' }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})