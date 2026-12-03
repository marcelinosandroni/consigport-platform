'use client'

import { useMemo, useState } from 'react'

import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { formatMoney } from '../../../shared/format/money.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { SelectField } from '../../../shared/ui/field.tsx'
import { StatCard } from '../../../shared/ui/stat-card.tsx'
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../../../shared/ui/table.tsx'
import { TextField } from '../../../shared/ui/field.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import {
  computeSimulation,
  normalizeCetBars,
  type Amortization,
  type SimulatorProposal,
} from './simulator.ts'

/** Default new-creditor proposal: the operator edits every field. */
const DEFAULT_PROPOSAL: SimulatorProposal = {
  rate: 1.2,
  term: 3,
  fees: 0,
  amortization: 'price',
}

export type SavingsSimulatorProps = {
  /** The selected installments: their amounts feed the current side of the comparison. */
  readonly installments: readonly { readonly amount: number }[]
  readonly locale: SupportedLocale
  readonly t: Translator
  /** While the submission is in flight, the CTA refuses a second click. */
  readonly disabled?: boolean
}

/**
 * The simulator: one card with the editable new-creditor proposal, the
 * side-by-side comparison, the CET bars and the CTA. Everything recomputes
 * synchronously as the operator types; nothing leaves the browser.
 */
export function SavingsSimulator({
  installments,
  locale,
  t,
  disabled = false,
}: SavingsSimulatorProps) {
  const [proposal, setProposal] = useState<SimulatorProposal>(() => ({
    ...DEFAULT_PROPOSAL,
    term: Math.max(installments.length, 1),
  }))

  const setField = (field: keyof SimulatorProposal, value: string) => {
    setProposal((current) => {
      if (field === 'amortization') {
        return { ...current, amortization: value as Amortization }
      }
      if (field === 'term') {
        return { ...current, term: Math.max(1, Number(value) || 1) }
      }
      return { ...current, [field]: Number(value) || 0 }
    })
  }

  const amounts = installments.map((installment) => installment.amount)
  const result = useMemo(() => computeSimulation(amounts, proposal), [
    amounts,
    proposal,
  ])
  const { currentShare, newShare } = normalizeCetBars(
    result.currentCET,
    result.newCET
  )

  const saving = result.monthlySavings
  const hasSaving = saving > 0

  const formatCET = (value: number): string =>
    `${new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)}%`

  const money = (value: number): string => formatMoney(value, locale)

  /** Money with an explicit sign, used for the savings highlights. */
  const signedMoney = (value: number): string => {
    const formatted = formatMoney(Math.abs(value), locale)
    return value > 0 ? `+${formatted}` : value < 0 ? `−${formatted}` : formatted
  }

  return (
    <Card className='flex flex-col gap-space-md p-space-md'>
      <div className='flex flex-col gap-space-sm'>
        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('simulator.title')}
        </p>
        <p className='text-body-md text-text-secondary'>{t('simulator.disclaimer')}</p>
      </div>

      {/* The new-creditor proposal: every change recomputes synchronously. */}
      <div className='grid gap-space-md md:grid-cols-4'>
        <TextField
          id='simulator-rate'
          label={t('simulator.rate')}
          type='number'
          step='0.01'
          min='0'
          value={String(proposal.rate)}
          onChange={(event) => setField('rate', event.target.value)}
          required
        />
        <TextField
          id='simulator-term'
          label={t('simulator.term')}
          type='number'
          min='1'
          value={String(proposal.term)}
          onChange={(event) => setField('term', event.target.value)}
          required
        />
        <TextField
          id='simulator-fees'
          label={t('simulator.fees')}
          type='number'
          step='0.01'
          min='0'
          value={String(proposal.fees)}
          onChange={(event) => setField('fees', event.target.value)}
          required
        />
        <SelectField
          id='simulator-amortization'
          label={t('simulator.amortization.label')}
          options={[
            { value: 'price', label: t('simulator.amortization.price') },
            { value: 'sac', label: t('simulator.amortization.sac') },
          ]}
          value={proposal.amortization}
          onChange={(event) => setField('amortization', event.target.value)}
          required
        />
      </div>

      {/* The values the submission carries: rate, term, fees, amortization. */}
      <input type='hidden' name='newCreditorRate' value={String(proposal.rate)} />
      <input
        type='hidden'
        name='newCreditorTerm'
        value={String(proposal.term)}
      />
      <input
        type='hidden'
        name='newCreditorFees'
        value={String(proposal.fees)}
      />
      <input type='hidden' name='amortization' value={proposal.amortization} />

      {/* Side-by-side comparison: current creditor vs. new creditor. */}
      <Table label={t('simulator.title')}>
        <TableHead>
          <TableRow>
            <TableHeader />
            <TableHeader>{t('simulator.currentCreditor')}</TableHeader>
            <TableHeader>{t('simulator.newCreditor')}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('simulator.monthlyInstallment')}
            </TableCell>
            <TableCell>{money(result.currentInstallment)}</TableCell>
            <TableCell>{money(result.newInstallment)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('simulator.totalOfInstallments')}
            </TableCell>
            <TableCell>{formatMoney(result.currentTotal, locale)}</TableCell>
            <TableCell>{formatMoney(result.newTotal, locale)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('simulator.cet')}
            </TableCell>
            <TableCell>{formatCET(result.currentCET)}</TableCell>
            <TableCell>{formatCET(result.newCET)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      {/* Highlighted savings: positive is mint, negative or zero is error. */}
      <div className='flex flex-col gap-space-md md:flex-row md:gap-space-md'>
        <StatCard
          label={t('simulator.monthlySavings')}
          value={signedMoney(result.monthlySavings)}
          annotation={
            result.currentInstallment !== result.newInstallment
              ? `${formatMoney(result.currentInstallment, locale)} → ${formatMoney(result.newInstallment, locale)}`
              : undefined
          }
          className={['border-l-4 pl-space-md', hasSaving ? 'border-l-secondary' : 'border-l-error'].join(' ')}
        />
        <StatCard
          label={t('simulator.totalSavings')}
          value={signedMoney(result.totalSavings)}
          annotation={
            result.currentTotal !== result.newTotal
              ? `${formatMoney(result.currentTotal, locale)} → ${formatMoney(result.newTotal, locale)}`
              : undefined
          }
          className={['border-l-4 pl-space-md', hasSaving ? 'border-l-secondary' : 'border-l-error'].join(' ')}
        />
      </div>

      {/* CET comparison bars: normalized to the higher CET, full width for the higher one. */}
      <Card className='flex flex-col gap-space-md p-space-md'>
        <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('simulator.cetBars')}
        </h2>
        <div className='flex flex-col gap-space-sm'>
          <div className='flex flex-col gap-space-xs'>
            <div className='flex items-baseline justify-between gap-space-sm'>
              <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
                {t('simulator.currentCreditor')}
              </span>
              <span className='font-mono text-text-primary'>{formatCET(result.currentCET)}</span>
            </div>
            <div className='w-full overflow-hidden rounded-sm bg-surface-container-high'>
              <div
                className='h-2 rounded-sm bg-primary'
                style={{ width: `${Math.round(currentShare * 100)}%` }}
              />
            </div>
          </div>
          <div className='flex flex-col gap-space-xs'>
            <div className='flex items-baseline justify-between gap-space-sm'>
              <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
                {t('simulator.newCreditor')}
              </span>
              <span className='font-mono text-text-primary'>{formatCET(result.newCET)}</span>
            </div>
            <div className='w-full overflow-hidden rounded-sm bg-surface-container-high'>
              <div
                className='h-2 rounded-sm bg-primary'
                style={{ width: `${Math.round(newShare * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* When there is no saving, the panel states it out loud; the CTA keeps working but loses emphasis. */}
      {!hasSaving ? (
        <Card className='flex flex-col items-start gap-space-sm p-space-md'>
          <StatusBadge tone='neutral'>{t('simulator.noSaving')}</StatusBadge>
        </Card>
      ) : null}

      <div className='flex flex-wrap justify-end gap-space-md pt-space-sm'>
        <Button
          type='submit'
          variant={hasSaving ? 'primary' : 'secondary'}
          disabled={disabled}
        >
          {t('simulator.cta')}
        </Button>
      </div>
    </Card>
  )
}
