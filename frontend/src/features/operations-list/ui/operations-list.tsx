'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import { ApiError, parseApiError } from '../../../shared/api/errors.ts'
import type { components } from '../../../shared/api/schema.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { TFunction } from 'i18next'
import { navigate } from '../../../framework/navigation.ts'
import { formatDateTime } from '../../../shared/format/date.ts'
import { formatMoney } from '../../../shared/format/money.ts'
import { statusTone } from '../../../shared/format/status.ts'
import { Button, buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../shared/ui/table.tsx'
import { generateReceiptPdf } from '../lib/receipt-pdf.ts'
import { collectAllOperations } from '../lib/collect-all-operations.ts'

type OperationSummary = components['schemas']['OperationSummary']

type FilterStatus = 'all' | 'inProgress' | 'completed' | 'rejected'
type FilterPeriod = '7d' | '30d' | 'all'

type Filters = {
  status: FilterStatus
  period: FilterPeriod
  search: string
}

const STATUS_BY_FILTER: Record<FilterStatus, readonly OperationSummary['status'][]> = {
  all: ['CREATED', 'PENDING', 'CONFIRMED', 'COMPLETED', 'REJECTED', 'INTEGRATION_ERROR'],
  inProgress: ['CREATED', 'PENDING', 'CONFIRMED', 'INTEGRATION_ERROR'],
  completed: ['COMPLETED'],
  rejected: ['REJECTED'],
}

const STATUS_OPTIONS: [FilterStatus, string][] = [
  ['all', 'myOperations.filter.statusAll'],
  ['inProgress', 'myOperations.filter.statusInProgress'],
  ['completed', 'myOperations.filter.statusCompleted'],
  ['rejected', 'myOperations.filter.statusRejected'],
]

const PERIOD_OPTIONS: [FilterPeriod, string][] = [
  ['7d', 'myOperations.filter.period7d'],
  ['30d', 'myOperations.filter.period30d'],
  ['all', 'myOperations.filter.periodAll'],
]

const TERMINAL_STATUSES = ['COMPLETED', 'REJECTED'] as const

const isTerminalStatus = (status: string): boolean =>
  (TERMINAL_STATUSES as readonly string[]).includes(status)

type DetailSnapshot = {
  readonly installmentsCount: number
  readonly rejectionReason: string | null
}

type OperationsListProps = {
  readonly initialOperations: OperationSummary[]
  readonly beneficiaryId: string
  readonly filters: Filters
  readonly locale: SupportedLocale
}

/** Aplica os filtros de status, período e busca sobre a lista carregada. */
export function filterOperations(
  operations: readonly OperationSummary[],
  filters: Filters,
): OperationSummary[] {
  return operations
    .filter((operation) => {
      if (filters.status !== 'all' && !STATUS_BY_FILTER[filters.status].includes(operation.status)) {
        return false
      }
      return true
    })
    .filter((operation) => {
      if (filters.period === 'all') {
        return true
      }
      const days = filters.period === '7d' ? 7 : 30
      const startedAt = Date.now() - days * 24 * 60 * 60 * 1000
      return Date.parse(operation.updatedAt) >= startedAt
    })
    .filter((operation) => {
      if (filters.search.length === 0) {
        return true
      }
      return (operation.protocol ?? '').startsWith(filters.search)
    })
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

function badgeFor(status: string, t: TFunction) {
  switch (status) {
    case 'COMPLETED':
      return { label: t('myOperations.badge.completed'), tone: 'success' as const }
    case 'REJECTED':
      return { label: t('myOperations.badge.rejected'), tone: 'error' as const }
    default:
      return { label: t('myOperations.badge.inProgress'), tone: statusTone(status) }
  }
}

export function OperationsList({
  initialOperations,
  beneficiaryId,
  filters: initialFilters,
  locale,
}: OperationsListProps) {
  const { t } = useTranslation()
  const [filters, setFilters] = useState<Filters>(initialFilters)
  const [detailMap, setDetailMap] = useState<Map<string, DetailSnapshot>>(new Map())
  const lastIdsRef = useRef<string[]>([])

  const query = useQuery({
    queryKey: ['operations', beneficiaryId, locale],
    queryFn: async () => {
      const client = createApiClient(resolveApiBaseUrl(), locale)
      // The API has no beneficiary filter and caps `size` at 100 while the
      // catalogue holds 121 rows: read every page (collectAllOperations) so
      // the beneficiary's own operations are never missed past page zero.
      return collectAllOperations(async (page) => {
        const { data, error } = await client.GET('/api/v1/portability-operations', {
          params: { query: { page, size: 100 } },
        })
        if (data === undefined) {
          throw parseApiError(error)
        }
        return { items: data.items, totalPages: data.totalPages }
      })
    },
    initialData: initialOperations,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })

  const failure = query.error instanceof ApiError ? query.error : undefined
  const operations = query.data ?? []
  const sessionOperations = operations.filter((op) => op.beneficiaryId === beneficiaryId)
  const filtered = filterOperations(sessionOperations, filters)

  // O número de parcelas e o motivo da rejeição só existem no detalhe da
  // operação; busca para as operações visíveis da página atual que ainda não
  // tenham o detalhe carregado — uma busca por protocolo que apenas estreita
  // linhas já conhecidas não dispara nova requisição (AC-03).
  useEffect(() => {
    const ids = filtered.map((op) => op.operationId)
    if (
      ids.length === lastIdsRef.current.length &&
      ids.every((id, index) => id === lastIdsRef.current[index])
    ) {
      return
    }
    const missing = ids.filter((id) => !detailMap.has(id))
    if (missing.length === 0) {
      lastIdsRef.current = ids
      return
    }
    lastIdsRef.current = ids

    ;(async () => {
      const results = await Promise.allSettled(
        missing.map((id) =>
          readApi((signal) =>
            createApiClient(resolveApiBaseUrl(), locale).GET(
              '/api/v1/portability-operations/{operationId}',
              { params: { path: { operationId: id } }, signal },
            ),
          ),
        ),
      )
      const next = new Map(detailMap)
      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value.kind === 'data') {
          const detail = result.value.data
          next.set(missing[index]!, {
            installmentsCount: detail.installments.length,
            rejectionReason: detail.rejectionReason,
          })
        }
      })
      setDetailMap(next)
    })()
  }, [filtered, beneficiaryId, locale, detailMap])

  const setStatus = useCallback(
    (value: FilterStatus) => {
      const next = { ...filters, status: value }
      setFilters(next)
      const url = new URL(window.location.href)
      url.searchParams.set('status', value)
      navigate(url.pathname + url.search.toString())
    },
    [filters],
  )

  const setPeriod = useCallback(
    (value: FilterPeriod) => {
      const next = { ...filters, period: value }
      setFilters(next)
      const url = new URL(window.location.href)
      url.searchParams.set('period', value)
      navigate(url.pathname + url.search.toString())
    },
    [filters],
  )

  const setSearch = useCallback((value: string) => {
    setFilters((current) => ({ ...current, search: value }))
  }, [])

  const persistSearch = useCallback(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('search', filters.search)
    navigate(url.pathname + url.search.toString())
  }, [filters.search])

  if (failure !== undefined) {
    return (
      <section className='flex flex-col gap-space-lg'>
        <PageHeader
          eyebrow={t('myOperations.eyebrow')}
          title={t('myOperations.title')}
        />
        <p className='text-body-md text-error'>
          {t(`errors.${failure.code}`, failure.message)}
        </p>
      </section>
    )
  }

  if (filtered.length === 0) {
    return (
      <section className='flex flex-col gap-space-lg'>
        <PageHeader
          eyebrow={t('myOperations.eyebrow')}
          title={t('myOperations.title')}
        />
        <Card className='flex flex-col items-center gap-space-md p-space-xl text-center max-w-[64ch] mx-auto'>
          <svg
            aria-hidden='true'
            viewBox='0 0 64 64'
            className='w-24 h-24 text-text-muted'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.5'
          >
            <rect width='48' height='36' x='8' y='14' rx='2' />
            <circle cx='12' cy='22' r='1.5' />
            <circle cx='20' cy='22' r='1.5' />
            <rect width='28' height='8' x='8' y='52' rx='1' />
          </svg>
          <h2 className='text-headline-md text-text-primary'>{t('myOperations.empty.title')}</h2>
          <a
            href='/'
            className={buttonClasses({ variant: 'secondary' })}
          >
            {t('myOperations.empty.cta')}
          </a>
        </Card>
      </section>
    )
  }

  return (
    <section className='flex flex-col gap-space-lg'>
      <div className='flex flex-col gap-space-sm md:flex-row md:items-center md:justify-between'>
        <div className='flex flex-col gap-space-sm md:flex-row md:items-center gap-space-md'>
          <label
            htmlFor='operations-filter-status'
            className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'
          >
            {t('myOperations.filter.status')}
          </label>
          <select
            id='operations-filter-status'
            value={filters.status}
            onChange={(event) => setStatus(event.target.value as FilterStatus)}
            className='rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-body-md text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
          >
            {STATUS_OPTIONS.map(([value, key]) => (
              <option key={value} value={value}>
                {t(key)}
              </option>
            ))}
          </select>
          <label
            htmlFor='operations-filter-period'
            className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'
          >
            {t('myOperations.filter.period')}
          </label>
          <select
            id='operations-filter-period'
            value={filters.period}
            onChange={(event) => setPeriod(event.target.value as FilterPeriod)}
            className='rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-body-md text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
          >
            {PERIOD_OPTIONS.map(([value, key]) => (
              <option key={value} value={value}>
                {t(key)}
              </option>
            ))}
          </select>
        </div>
        <div className='flex items-center gap-space-sm w-full md:w-auto'>
          <input
            type='search'
            placeholder={t('myOperations.search.placeholder')}
            value={filters.search}
            onChange={(event) => setSearch(event.target.value)}
            onBlur={persistSearch}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                persistSearch()
              }
            }}
            className='flex-1 rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-body-md text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
          />
        </div>
      </div>

      <Table label='Operações do beneficiário'>
        <TableHead>
          <TableRow>
            <TableHeader>{t('myOperations.table.protocol')}</TableHeader>
            <TableHeader>{t('myOperations.table.beneficiary')}</TableHeader>
            <TableHeader>{t('myOperations.table.installments')}</TableHeader>
            <TableHeader>{t('myOperations.table.total')}</TableHeader>
            <TableHeader>{t('myOperations.table.status')}</TableHeader>
            <TableHeader>{t('myOperations.table.updatedAt')}</TableHeader>
            <TableHeader />
          </TableRow>
        </TableHead>
        <TableBody>
          {filtered.map((operation) => {
            const snapshot = detailMap.get(operation.operationId)
            const installments = snapshot?.installmentsCount ?? '—'
            const rejectionReason = snapshot?.rejectionReason ?? null
            const { label, tone } = badgeFor(operation.status, t)
            const terminal = isTerminalStatus(operation.status)
            const badgeTitle =
              rejectionReason !== null && operation.status === 'REJECTED'
                ? `${label} — ${rejectionReason}`
                : label

            return (
              <TableRow key={operation.operationId}>
                <TableCell className='font-mono'>{operation.protocol ?? '—'}</TableCell>
                <TableCell>{operation.beneficiaryId}</TableCell>
                <TableCell>{installments}</TableCell>
                <TableCell>{formatMoney(operation.totalAmount, locale)}</TableCell>
                <TableCell>
                  <StatusBadge tone={tone} title={badgeTitle}>
                    {label}
                  </StatusBadge>
                </TableCell>
                <TableCell>{formatDateTime(operation.updatedAt, locale)}</TableCell>
                <TableCell>
                  <div className='flex items-center gap-space-xs'>
                    <a
                      href={`/auditoria?operationId=${encodeURIComponent(operation.operationId)}`}
                      className={buttonClasses({ variant: 'ghost' })}
                    >
                      {t('myOperations.action.trail')}
                    </a>
                    <Button
                      variant='ghost'
                      disabled={!terminal}
                      title={terminal ? undefined : t('myOperations.receipt.disabledTooltip')}
                      onClick={() => {
                        const pdf = generateReceiptPdf({
                          protocol: operation.protocol,
                          beneficiaryId: operation.beneficiaryId,
                          total: formatMoney(operation.totalAmount, locale),
                          installments: snapshot?.installmentsCount ?? 0,
                          status: operation.status,
                          updatedAt: formatDateTime(operation.updatedAt, locale),
                          issuedAt: formatDateTime(new Date().toISOString(), locale),
                        })
                        const blob = new Blob([pdf as unknown as ArrayBuffer], { type: 'application/pdf' })
                        const url = URL.createObjectURL(blob)
                        const anchor = document.createElement('a')
                        anchor.href = url
                        anchor.download = `comprovante-${
                          operation.protocol ?? 'operacao'
                        }.pdf`
                        anchor.click()
                        URL.revokeObjectURL(url)
                      }}
                    >
                      {t('myOperations.action.receipt')}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </section>
  )
}
