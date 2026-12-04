'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { components } from '../../../shared/api/schema.ts'
import { formatDate } from '../../../shared/format/date.ts'
import { formatMoney, sumAmounts } from '../../../shared/format/money.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Badge } from '../../../shared/ui/badge.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from '../../../shared/ui/table.tsx'
import { SelectionSummary } from './selection-summary.tsx'

/**
 * The agenda of the beneficiary, with the selection of the installments.
 *
 * The island is the leaf: it owns the selection and the total, and nothing
 * else. The data arrives from the server, already fetched — the browser never
 * asks the API for the agenda.
 *
 * Only an `OPEN` installment can be chosen: a closed one is a debt already
 * discounted, and offering it would be offering an operation the API refuses.
 * The disabled checkbox says why — the situation chip of its own row is the
 * reason the assistive technology reads — and the row carries the same
 * strike-through the eye reads.
 */

export type AgendaInstallment = components['schemas']['Installment']

export type InstallmentTableProps = {
  installments: readonly AgendaInstallment[]
  beneficiaryId: string
}

export function InstallmentTable({ installments, beneficiaryId }: InstallmentTableProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set())

  const eligible = installments.filter((installment) => installment.status === 'OPEN')
  const selected = eligible.filter((installment) => selectedIds.has(installment.installmentId))
  const total = sumAmounts(selected.map((installment) => installment.amount))
  const agreements = [...new Set(installments.map((installment) => installment.agreementId))]

  const toggle = (installmentId: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(installmentId)) {
        next.delete(installmentId)
      } else {
        next.add(installmentId)
      }
      return next
    })
  }

  const clear = () => setSelectedIds(new Set())

  // The selection travels to the next step in the URL: the portability screen
  // reads the same installments the user chose here, and the agreement they
  // belong to.
  const continueToPortability = () => {
    const query = new URLSearchParams({
      beneficiaryId,
      agreementId: selected[0]?.agreementId ?? '',
      installments: selected.map((installment) => installment.installmentId).join(','),
    })
    window.history.pushState(null, '', `/portabilidade?${query.toString()}`)
  }

  return (
    <div className='flex flex-col gap-space-lg lg:flex-row lg:items-start'>
      <div className='flex min-w-0 flex-1 flex-col gap-space-md'>
        <div className='flex flex-wrap items-center justify-between gap-space-sm rounded-lg border border-border-subtle bg-surface-raised px-space-md py-space-sm'>
          <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
            {t('agenda.tableCaption')} :: {t('agenda.agreements', { count: agreements.length })}{' '}
            {agreements.join(' / ')}
          </p>
          <Badge tone='neutral'>{t('agenda.records', { count: installments.length })}</Badge>
        </div>

        <Table label={t('agenda.tableLabel')}>
          <TableHead>
            <TableRow>
              <TableHeader className='w-16'>{t('agenda.selection')}</TableHeader>
              <TableHeader>{t('agenda.installment')}</TableHeader>
              <TableHeader>{t('agenda.agreement')}</TableHeader>
              <TableHeader className='text-right'>{t('agenda.amount')}</TableHeader>
              <TableHeader>{t('agenda.discountDate')}</TableHeader>
              <TableHeader>{t('agenda.status')}</TableHeader>
            </TableRow>
          </TableHead>

          <TableBody>
            {installments.map((installment) => {
              const open = installment.status === 'OPEN'
              const checked = selectedIds.has(installment.installmentId)
              const situationId = `situacao-${installment.installmentId}`

              return (
                <TableRow
                  key={installment.installmentId}
                  className={checked ? 'bg-primary/5' : undefined}
                >
                  <TableCell>
                    {/* The label wraps the control: the touch area is 44px, the
                        box is 20px, and the name of the control is its own. */}
                    <label className='flex min-h-11 min-w-11 items-center justify-center'>
                      <input
                        type='checkbox'
                        className='size-5 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                        checked={checked}
                        disabled={!open}
                        onChange={() => toggle(installment.installmentId)}
                        aria-label={t('agenda.selectLabel', {
                          installmentId: installment.installmentId,
                        })}
                        // A disabled control explains itself by the row it
                        // lives in: the situation chip is the reason.
                        aria-describedby={open ? undefined : situationId}
                      />
                    </label>
                  </TableCell>

                  <TableCell
                    className={[
                      'font-mono text-body-sm',
                      open ? undefined : 'line-through text-text-muted',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {installment.installmentId}
                  </TableCell>
                  <TableCell className='font-mono text-body-sm'>{installment.agreementId}</TableCell>
                  <TableCell className='font-mono text-body-sm tabular-nums'>
                    {formatMoney(installment.amount, locale)}
                  </TableCell>
                  <TableCell>{formatDate(installment.discountDate, locale)}</TableCell>
                  <TableCell>
                    <span id={situationId} className='inline-flex'>
                      {open ? (
                        <StatusBadge tone='success'>{t('agenda.statusOpen')}</StatusBadge>
                      ) : (
                        <StatusBadge tone='technical' withDot={false}>
                          <span aria-hidden='true'>×</span>
                          {t('agenda.statusNotEligible')}
                        </StatusBadge>
                      )}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        <p className='flex items-center gap-space-sm text-body-sm text-text-secondary'>
          <span aria-hidden='true' className='font-mono text-text-muted'>
            ℹ
          </span>
          {t('agenda.onlyEligibleNote')}
        </p>
      </div>

      <SelectionSummary
        selected={selected}
        totalLabel={formatMoney(total, locale)}
        onClear={clear}
        onContinue={continueToPortability}
      />
    </div>
  )
}