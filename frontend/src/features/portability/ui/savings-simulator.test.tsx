import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { computeSimulation, normalizeCetBars } from './simulator.ts'
import { SavingsSimulator } from './savings-simulator.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'

const t = createTranslator('pt-BR')

const renderSimulator = (
  installments: { amount: number }[] = [
    { amount: 150 },
    { amount: 150 },
    { amount: 150 },
  ]
) => render(<SavingsSimulator installments={installments} locale='pt-BR' t={t} />)

describe('computeSimulation', () => {
  it('AC-01 — matches the hand-computed reference: 3 x R$ 150,00 at 1.2% a.m. over 3 months', () => {
    const result = computeSimulation(
      [150, 150, 150],
      { rate: 1.2, term: 3, fees: 0, amortization: 'price' }
    )

    expect(result.currentInstallment).toBe(150)
    expect(result.currentTotal).toBe(450)
    expect(result.currentCET).toBe(34.49)
    expect(result.newInstallment).toBe(153.61)
    expect(result.newTotal).toBe(460.83)
    expect(result.newCET).toBe(15.39)
    expect(result.monthlySavings).toBe(-3.61)
    expect(result.totalSavings).toBe(-10.83)
  })

  it('SAC amortization: first installment carries the full interest on the balance', () => {
    const result = computeSimulation(
      [1000],
      { rate: 1, term: 10, fees: 0, amortization: 'sac' }
    )

    // First SAC installment: fixed principal 100 + interest on 1000 at 1% = 110.
    expect(result.newInstallment).toBe(110)
    expect(result.totalSavings).toBeLessThan(0)
  })

  it('fees are added to the new total', () => {
    const base = computeSimulation([1000], { rate: 1, term: 10, fees: 0, amortization: 'price' })
    const withFees = computeSimulation([1000], { rate: 1, term: 10, fees: 50, amortization: 'price' })

    expect(withFees.newTotal).toBe(base.newTotal + 50)
    expect(withFees.totalSavings).toBe(base.totalSavings - 50)
  })

  it('a zero rate falls back to principal divided by the term', () => {
    const result = computeSimulation([300], { rate: 0, term: 3, fees: 0, amortization: 'price' })

    expect(result.newInstallment).toBe(100)
    expect(result.newTotal).toBe(300)
    expect(result.monthlySavings).toBe(200)
  })
})

describe('normalizeCetBars', () => {
  it('the higher CET occupies the full width and the other is proportional', () => {
    const shares = normalizeCetBars(34.49, 15.39)

    expect(shares.currentShare).toBe(1)
    expect(shares.newShare).toBeCloseTo(0.4462, 3)
  })

  it('equal CETs occupy the full width on both sides', () => {
    const shares = normalizeCetBars(10, 10)

    expect(shares.currentShare).toBe(1)
    expect(shares.newShare).toBe(1)
  })

  it('draws no bar at all without any CET to compare', () => {
    // A zero-rate proposal on both sides: there is no higher bar to fill.
    expect(normalizeCetBars(0, 0)).toEqual({ currentShare: 0, newShare: 0 })
  })
})

describe('SavingsSimulator UI', () => {
  it('shows the side-by-side comparison and the savings for the reference scenario', () => {
    renderSimulator()

    expect(screen.getByText('Simulador de economia')).toBeInTheDocument()
    expect(screen.getAllByText('Credor atual')).toHaveLength(2)
    expect(screen.getAllByText('Novo credor')).toHaveLength(2)
    expect(screen.getByText('R$ 150,00')).toBeInTheDocument()
    expect(screen.getByText('−R$ 3,61')).toBeInTheDocument()
    expect(screen.getByText('−R$ 10,83')).toBeInTheDocument()
    // Disclaimer is always present.
    expect(screen.getByText(/Simulação estimada/)).toBeInTheDocument()
    // The CTA keeps working even with no saving, but loses emphasis.
    expect(screen.getByRole('button', { name: 'Continuar para portabilidade' })).not.toBeDisabled()
  })

  it('AC-02 — editing the rate recomputes installment, total and CET without a request', () => {
    renderSimulator()

    expect(screen.getByText('R$ 153,61')).toBeInTheDocument()
    expect(screen.getAllByText('15,39%')).toHaveLength(2)

    const rate = screen.getByLabelText('Taxa mensal (%)') as HTMLInputElement
    fireEvent.change(rate, { target: { value: '2.0' } })

    expect(screen.getByText('R$ 156,04')).toBeInTheDocument()
    expect(screen.getAllByText('26,82%')).toHaveLength(2)
    expect(screen.queryByText('R$ 153,61')).not.toBeInTheDocument()
  })

  it('AC-03 — savings below zero shows the no-saving notice and keeps the CTA enabled', () => {
    renderSimulator()

    expect(screen.getByText('Na proposta atual não há economia. Ajuste a taxa, o prazo ou as tarifas.')).toBeInTheDocument()
    const cta = screen.getByRole('button', { name: 'Continuar para portabilidade' })
    expect(cta).not.toBeDisabled()
    expect(cta).not.toHaveClass(/bg-primary/)
  })

  it('AC-04 — CET bars: both CET values labeled, the higher bar occupies the full width', () => {
    renderSimulator()

    const bars = [...document.querySelectorAll('div')].filter((el) =>
      el.classList.contains('h-2') && el.classList.contains('bg-primary')
    )
    expect(bars).toHaveLength(2)

    // Current CET (34.49) is higher than the new one (15.39): full width.
    expect(bars[0]).toHaveStyle('width: 100%')
    // New bar is proportional: round(15.39 / 34.49 * 100) = 45%.
    expect(bars[1]).toHaveStyle('width: 45%')
  })

  it('AC-05 — switching the amortization to SAC recomputes the first installment', () => {
    renderSimulator()

    fireEvent.change(screen.getByLabelText('Amortização'), { target: { value: 'sac' } })

    // SAC: fixed principal of 150 plus the interest on the whole balance
    // at the declared monthly rate (1.2% of 450 = 5,40).
    expect(screen.getByText('R$ 155,40')).toBeInTheDocument()
  })

  it('AC-06 — the declared fees are part of the comparison', () => {
    renderSimulator()

    fireEvent.change(screen.getByLabelText('Tarifas'), { target: { value: '50' } })

    // The fees ride in the new total: the gap to the current creditor grows
    // from 10,83 to 60,83.
    expect(screen.getByText('−R$ 60,83')).toBeInTheDocument()
  })

  it('keeps the term honest when the operator clears the field', () => {
    renderSimulator()

    fireEvent.change(screen.getByLabelText('Prazo (meses)'), { target: { value: '' } })

    // A blank term is not a zero month: one installment of the whole balance,
    // and the comparison says the move out loud.
    expect(screen.getByText(/R\$ 150,00 → R\$ 455,40/)).toBeInTheDocument()
  })

  it('a proposal with no saving shows the zero without a sign and no annotation', () => {
    // 3 x R$ 150,00 at 0%: the new installment equals the current one.
    renderSimulator()

    fireEvent.change(screen.getByLabelText('Taxa mensal (%)'), { target: { value: '0' } })

    // Both savings are zero, said without a sign: there is no gap to paint.
    expect(screen.getAllByText('R$ 0,00')).toHaveLength(2)
    expect(screen.queryByText(/^[+−]/)).not.toBeInTheDocument()
  })

  it('positive savings wear the primary emphasis', () => {
    // 3 x R$ 150 with a 0% new proposal: the new installment is 150 and the total matches.
    render(<SavingsSimulator installments={[{ amount: 150 }, { amount: 150 }, { amount: 150 }]} locale='pt-BR' t={t} />)

    const term = screen.getByLabelText('Prazo (meses)') as HTMLInputElement
    fireEvent.change(term, { target: { value: '6' } })

    const cta = screen.getByRole('button', { name: 'Continuar para portabilidade' })
    expect(screen.getByText('+R$ 71,82')).toBeInTheDocument()
    expect(cta).toHaveClass(/bg-primary/)
  })
})
