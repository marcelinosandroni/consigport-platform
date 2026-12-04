import type { ReactNode } from 'react'

import { HomePage } from './pages/home.tsx'
import { NotFoundPage } from './pages/not-found.tsx'
import { SearchPage } from '../features/search/server/page.tsx'
import { AgendaPage } from '../features/agenda/server/page.tsx'
import { AgendaWithoutBeneficiary } from '../features/agenda/ui/agenda-without-beneficiary.tsx'
import { AuditPage } from '../features/audit/server/page.tsx'
import { AuditWithoutOperation } from '../features/audit/ui/audit-without-operation.tsx'
import { AuthorizationPage } from '../features/authorization/server/page.tsx'
import { OperationPage } from '../features/operations/server/page.tsx'
import { OperationWithoutId } from '../features/operations/ui/operation-without-id.tsx'
import { OperationsListPage } from '../features/operations-list/server/page.tsx'
import { OperationsWithoutBeneficiary } from '../features/operations-list/ui/operations-without-beneficiary.tsx'
import { PortabilityPage, PortabilityWithoutSelection } from '../features/portability/server/page.tsx'
import { DEFAULT_LOCALE, type SupportedLocale } from '../shared/i18n/locales.ts'
import { createTranslator, type Translator } from '../shared/i18n/server.ts'

/**
 * The route table.
 *
 * The router is the only place that knows which screen answers which address.
 * The features own their pages; the router only hands them the language of
 * the reader and what the URL carries.
 */

type RouteContext = {
  t: Translator
  locale: SupportedLocale
  searchParams: URLSearchParams
}

type Route = {
  path: string
  render: (context: RouteContext) => ReactNode
}

const ROUTES: Route[] = [
  { path: '/', render: ({ t }) => <HomePage t={t} /> },
  { path: '/busca', render: ({ t }) => <SearchPage t={t} /> },
  {
    path: '/autorizacao',
    render: ({ t, searchParams }) => {
      const beneficiaryId = searchParams.get('beneficiaryId')?.trim() ?? ''
      return <AuthorizationPage t={t} defaultBeneficiaryId={beneficiaryId} />
    },
  },
  {
    path: '/portabilidade',
    render: ({ t, locale, searchParams }) => {
      const beneficiaryId = searchParams.get('beneficiaryId')?.trim() ?? ''
      const agreementId = searchParams.get('agreementId')?.trim() ?? ''
      const installmentIds = (searchParams.get('installments') ?? '')
        .split(',')
        .map((installmentId) => installmentId.trim())
        .filter((installmentId) => installmentId.length > 0)

      if (beneficiaryId.length === 0 || agreementId.length === 0 || installmentIds.length === 0) {
        return <PortabilityWithoutSelection t={t} />
      }

      return (
        <PortabilityPage
          beneficiaryId={beneficiaryId}
          agreementId={agreementId}
          installmentIds={installmentIds}
          locale={locale}
          t={t}
        />
      )
    },
  },
  {
    path: '/operacoes',
    render: ({ t, locale, searchParams }) => {
      const operationId = searchParams.get('operationId')?.trim() ?? ''

      return operationId.length > 0 ? (
        <OperationPage operationId={operationId} locale={locale} t={t} />
      ) : (
        <OperationWithoutId />
      )
    },
  },
  {
    path: '/agenda',
    render: ({ t, locale, searchParams }) => {
      const beneficiaryId = searchParams.get('beneficiaryId')?.trim() ?? ''

      return beneficiaryId.length > 0 ? (
        <AgendaPage beneficiaryId={beneficiaryId} locale={locale} t={t} />
      ) : (
        <AgendaWithoutBeneficiary />
      )
    },
  },
  {
    path: '/auditoria',
    render: ({ t, locale, searchParams }) => {
      const operationId = searchParams.get('operationId')?.trim() ?? ''

      return operationId.length > 0 ? (
        <AuditPage operationId={operationId} locale={locale} t={t} />
      ) : (
        <AuditWithoutOperation />
      )
    },
  },
  {
    path: '/minhas-operacoes',
    render: ({ t, locale, searchParams }) => {
      const beneficiaryId = searchParams.get('beneficiaryId')?.trim() ?? ''

      return beneficiaryId.length > 0 ? (
        <OperationsListPage
          beneficiaryId={beneficiaryId}
          locale={locale}
          searchParams={searchParams}
          t={t}
        />
      ) : (
        <OperationsWithoutBeneficiary t={t} />
      )
    },
  },
]

export const NOT_FOUND_PATH = '/404'

function normalize(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1)
  return pathname
}

/**
 * Resolves the screen of a request.
 *
 * The whole URL is the input: the path chooses the screen, the query carries
 * what the screen needs — the beneficiary of the agenda, for instance.
 */
export function resolveRoute(url: URL, locale: SupportedLocale = DEFAULT_LOCALE): ReactNode {
  const normalized = normalize(url.pathname)
  const route = ROUTES.find((candidate) => candidate.path === normalized)
  const t = createTranslator(locale)

  if (route === undefined) {
    return <NotFoundPage t={t} />
  }

  return route.render({ t, locale, searchParams: url.searchParams })
}
