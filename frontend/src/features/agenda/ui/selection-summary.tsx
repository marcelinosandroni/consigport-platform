'use client'

import { useTranslation } from 'react-i18next'

import type { AgendaInstallment } from './installment-table.tsx'
import { formatDate } from '../../../shared/format/date.ts'
import { formatMoney } from '../../../shared/format/money.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Badge } from '../../../shared/ui/badge.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'

/**
 * The summary of the selection.
 *
 * The total is not stored: it is recalculated from the selection every time
 * the selection changes, so the number on the screen and the number in the
 * request can never drift apart. The amount is announced politely, because a
 * screen reader user needs to hear that the total moved.
 *
 * The panel is one stat — the total in `metric-stat`, the only number that
 * dominates the screen — plus the detail that makes the number honest: which
 * installment carries it, under which agreement, due when. And the sentence
 * that says nothing is written before the CIP confirms, because the reader
 * has the right to know the selection is still only a selection.
 */

export type SelectionSummaryProps = {
  /** The installments the reader chose, in the order they were chosen. */
  selected: readonly AgendaInstallment[]
  /** The total, already formatted for the reader. */
  totalLabel: string
  onClear: () => void
  onContinue: () => void
}

/** The lock of the note: no change lands on the payslip before the CIP. */
function LockIcon() {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 16 16'
      className='size-4 shrink-0 fill-none stroke-current'
      strokeWidth={1.5}
    >
      <rect x='3' y='7' width='10' height='7' rx='1' />
      <path d='M5.5 7V5a2.5 2.5 0 0 1 5 0v2' />
    </svg>
  )
}

export function SelectionSummary({
  selected,
  totalLabel,
  onClear,
  onContinue,
}: SelectionSummaryProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const empty = selected.length === 0
  const first = selected[0]

  // One installment names itself and its amount; more than one names the
  // first and counts the rest, so the row never lies about being complete.
  const installmentLabel =
    first === undefined
      ? '—'
      : selected.length === 1
        ? `${first.installmentId} (${formatMoney(first.amount, locale)})`
        : `${first.installmentId} ${t('agenda.summaryMore', { count: selected.length - 1 })}`

  const rows: readonly { label: string; value: string }[] = [
    { label: t('agenda.summaryParcela'), value: installmentLabel },
    { label: t('agenda.summaryAgreement'), value: first?.agreementId ?? '—' },
    {
      label: t('agenda.summaryDueDate'),
      value: first === undefined ? '—' : formatDate(first.discountDate, locale),
    },
  ]

  return (
    <Card className='flex flex-col gap-space-md p-space-md lg:sticky lg:top-24'>
      <div className='flex flex-wrap items-baseline justify-between gap-space-sm'>
        <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('agenda.summary')}
        </h2>
        <Badge tone={empty ? 'neutral' : 'highlight'}>
          {empty ? t('agenda.selectionEmpty') : t('agenda.selectedCount', { count: selected.length })}
        </Badge>
      </div>

      <div className='flex flex-col gap-space-xs rounded-lg border border-border-subtle bg-surface-base p-space-md'>
        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
          {t('agenda.total')}
        </p>
        <p aria-live='polite' className='text-metric-stat-mobile md:text-metric-stat'>
          {totalLabel}
        </p>
        {empty ? null : (
          <p className='flex items-center gap-space-sm text-body-sm text-text-secondary'>
            <span aria-hidden='true' className='size-2 rounded-full bg-secondary' />
            {t('agenda.summaryTotalNote')}
          </p>
        )}
      </div>

      <dl className='flex flex-col gap-space-sm border-t border-border-subtle pt-space-md'>
        {rows.map((row) => (
          <div key={row.label} className='flex items-baseline justify-between gap-space-md'>
            <dt className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {row.label}
            </dt>
            <dd className='font-mono text-body-sm text-text-primary'>{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className='flex flex-col gap-space-sm border-t border-border-subtle pt-space-md'>
        <Button onClick={onContinue} disabled={empty}>
          {t('agenda.continue')}
          <span aria-hidden='true'>→</span>
        </Button>
        <Button variant='secondary' onClick={onClear} disabled={empty}>
          {t('agenda.clear')}
        </Button>
        <p className='flex items-start gap-space-sm text-body-sm text-text-muted'>
          <LockIcon />
          {t('agenda.summaryLockNote')}
        </p>
      </div>
    </Card>
  )
}