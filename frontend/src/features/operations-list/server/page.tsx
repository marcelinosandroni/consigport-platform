import type { ReactNode } from 'react'

import { createApiClient, readApi, resolveApiBaseUrl } from '../../../shared/api/client.ts'
import type { components } from '../../../shared/api/schema.ts'
import type { SupportedLocale } from '../../../shared/i18n/locales.ts'
import type { Translator } from '../../../shared/i18n/server.ts'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { OperationsList } from '../ui/operations-list.tsx'
import { collectAllOperations } from '../lib/collect-all-operations.ts'

type OperationSummary = components['schemas']['OperationSummary']

type FilterStatus = 'all' | 'inProgress' | 'completed' | 'rejected'
type FilterPeriod = '7d' | '30d' | 'all'

type ListFilters = {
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

export type OperationsListPageProps = {
  beneficiaryId: string
  locale: SupportedLocale
  searchParams: URLSearchParams
  t: Translator
}

function readFilters(searchParams: URLSearchParams): ListFilters {
  const status = (searchParams.get('status') ?? 'all') as FilterStatus
  const period = (searchParams.get('period') ?? '30d') as FilterPeriod
  return {
    status: STATUS_BY_FILTER[status] !== undefined ? status : 'all',
    period: period === '7d' || period === 'all' ? period : '30d',
    search: searchParams.get('search') ?? '',
  }
}

function OperationsListShell({ t, children }: { readonly t: Translator; children: ReactNode }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('myOperations.eyebrow')}
        title={t('myOperations.title')}
      />
      {children}
    </section>
  )
}

function OperationsListFallback({ t }: { readonly t: Translator }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('myOperations.eyebrow')}
        title={t('myOperations.title')}
      />
      <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
        {t('operations.loading')}
      </p>
    </section>
  )
}

/**
 * A lista de operações do beneficiário da sessão.
 *
 * A primeira leitura acontece no servidor, durante o render, e o browser
 * assume a partir daí: reaplica os filtros da URL, refaz a consulta a cada
 * trinta segundos e ao ganhar o foco, e comprovante/trilha são ações da linha.
 */
export async function OperationsListContent({
  beneficiaryId,
  locale,
  t,
  searchParams,
}: OperationsListPageProps) {
  const client = createApiClient(resolveApiBaseUrl(), locale)
  const outcome = await readApi((signal) =>
    client.GET('/api/v1/portability-operations', {
      params: { query: { page: 0, size: 100 } },
      signal,
    }),
  )

  if (outcome.kind === 'silence') {
    return <OperationsListFallback t={t} />
  }

  if (outcome.kind === 'failure') {
    return (
      <section className='flex flex-col gap-space-lg'>
        <PageHeader
          eyebrow={t('myOperations.eyebrow')}
          title={t('myOperations.title')}
        />
        <p className='text-body-md text-error'>{t(`errors.${outcome.failure.code}`, outcome.failure.message)}</p>
      </section>
    )
  }

  // No beneficiary filter and `size` capped at 100 (the demo holds 121 rows):
  // read the whole catalogue — the same walk the island runs — so the
  // beneficiary's own operations are complete and correctly ordered, never
  // missing past the first page.
  const firstPage = outcome.data
  const catalogo = await collectAllOperations(async (page) => {
    if (page === 0) {
      return { items: firstPage.items, totalPages: firstPage.totalPages }
    }
    const next = await readApi((signal) =>
      client.GET('/api/v1/portability-operations', {
        params: { query: { page, size: 100 } },
        signal,
      }),
    )
    return next.kind === 'data'
      ? { items: next.data.items, totalPages: next.data.totalPages }
      : { items: [], totalPages: page }
  })

  const operations = catalogo
    .filter((operation) => operation.beneficiaryId === beneficiaryId)
    .sort(
      (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    )

  return (
    <OperationsList
      initialOperations={operations}
      beneficiaryId={beneficiaryId}
      filters={readFilters(searchParams)}
      locale={locale}
    />
  )
}

/** A lista de operações do beneficiário que a URL nomeou. */
export function OperationsListPage(props: OperationsListPageProps) {
  return (
    <OperationsListShell t={props.t}>
      <OperationsListContent {...props} />
    </OperationsListShell>
  )
}
