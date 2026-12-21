import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { I18nProvider } from '../shared/i18n/provider.tsx'
import { QueryProvider } from '../shared/api/query-provider.tsx'
import { resolveRoute } from './router.tsx'

const route = (path: string) => new URL(path, 'http://localhost')

function renderWithI18n(node: React.ReactNode) {
  return render(<I18nProvider><QueryProvider>{node}</QueryProvider></I18nProvider>)
}

describe('resolveRoute', () => {
  it('renders the home page for the root path', () => {
    renderWithI18n(resolveRoute(route('/')))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Do consentimento à conclusão, sem papelada.',
    )
  })

  it('renders a section page for a known path', () => {
    renderWithI18n(resolveRoute(route('/portabilidade')))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Solicitar portabilidade')
  })

  it('ignores a trailing slash', () => {
    renderWithI18n(resolveRoute(route('/agenda/')))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Agenda de descontos')
  })

  it('asks for the beneficiary when the agenda has none', () => {
    renderWithI18n(resolveRoute(route('/agenda')))

    expect(screen.getByText('Informe o beneficiário para ver a agenda.')).toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar beneficiário')).toBeInTheDocument()
  })

  it('asks for the operation when the panel has none', () => {
    renderWithI18n(resolveRoute(route('/operacoes')))

    expect(screen.getByText('Informe a operação para acompanhar o status.')).toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar operação')).toBeInTheDocument()
  })

  it('asks for the operation when the audit trail has none', () => {
    renderWithI18n(resolveRoute(route('/auditoria')))

    expect(screen.getByText('Informe a operação para ver a trilha de auditoria.')).toBeInTheDocument()
    expect(screen.getByLabelText('Selecionar operação')).toBeInTheDocument()
  })

  it('renders the not found page for an unknown path', () => {
    renderWithI18n(resolveRoute(route('/rota-inexistente')))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Página não encontrada')
  })

  it('renders the page in the requested language', () => {
    renderWithI18n(resolveRoute(route('/'), 'en'))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'From consent to conclusion, without paperwork.',
    )
  })

  it('renders the page in Spanish', () => {
    renderWithI18n(resolveRoute(route('/portabilidade'), 'es'))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Solicitar portabilidad')
  })

  it('renders the beneficiary search for /busca', () => {
    renderWithI18n(resolveRoute(route('/busca')))

    expect(screen.getByLabelText('Buscar beneficiário')).toBeInTheDocument()
  })

  it('carries the whole selection of the URL to the portability screen', () => {
    renderWithI18n(
      resolveRoute(
        route('/portabilidade?beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-001,PAR-002'),
      ),
    )

    // A complete selection is not refused: the portability screen opens,
    // with the shell of the screen while the agenda is read.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Solicitar portabilidade')
    expect(screen.queryByText('Nenhuma parcela selecionada. Escolha as parcelas na agenda.')).not.toBeInTheDocument()
  })

  it('asks for the selection when the URL names no installment', () => {
    renderWithI18n(resolveRoute(route('/portabilidade?beneficiaryId=BEN-001&agreementId=AGR-001')))

    expect(screen.getByText('Nenhuma parcela selecionada. Escolha as parcelas na agenda.')).toBeInTheDocument()
  })

  it('hands the beneficiary of the URL to the consent screen', () => {
    renderWithI18n(resolveRoute(route('/autorizacao?beneficiaryId=BEN-007')))

    expect(screen.getByLabelText('Beneficiário')).toHaveValue('BEN-007')
  })

  it('asks for the beneficiary on a bare consent address', () => {
    renderWithI18n(resolveRoute(route('/autorizacao')))

    expect(screen.getByLabelText('Beneficiário')).toHaveValue('')
  })

  it('names the screen each address carries the parameter to', () => {
    // The screens themselves are async Server Components — rendered by the
    // real server — but the route table hands them the whole address, and
    // that wiring is what these assertions prove.
    const operation = resolveRoute(route('/operacoes?operationId=PRT-1')) as React.ReactElement<{
      operationId: string
    }>
    expect(operation.props.operationId).toBe('PRT-1')

    const agenda = resolveRoute(route('/agenda?beneficiaryId=BEN-001')) as React.ReactElement<{
      beneficiaryId: string
    }>
    expect(agenda.props.beneficiaryId).toBe('BEN-001')

    const audit = resolveRoute(route('/auditoria?operationId=PRT-2')) as React.ReactElement<{
      operationId: string
    }>
    expect(audit.props.operationId).toBe('PRT-2')
  })

  it('refuses a selection the URL names in pieces that are not installments', () => {
    // `installments=,` carries no installment id at all: the same state as
    // a selection that was never made.
    renderWithI18n(
      resolveRoute(
        route('/portabilidade?beneficiaryId=BEN-001&agreementId=AGR-001&installments=,'),
      ),
    )

    expect(screen.getByText('Nenhuma parcela selecionada. Escolha as parcelas na agenda.')).toBeInTheDocument()
  })

  it('asks for the beneficiary when my-operations has none', () => {
    renderWithI18n(resolveRoute(route('/minhas-operacoes')))

    // No beneficiary in the URL: the screen asks for one instead of
    // showing an empty list by mistake.
    expect(screen.getByText('Selecione um beneficiário para ver as operações')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buscar outro beneficiário' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('names the my-operations screen for the beneficiary the URL carries', () => {
    // The screen is an async Server Component: the router hands it the
    // address whole — the test proves the wiring of the route table.
    const element = resolveRoute(route('/minhas-operacoes?beneficiaryId=BEN-009&status=rejected'))

    expect(element).not.toBeNull()
    const page = element as React.ReactElement<{ beneficiaryId: string; searchParams: URLSearchParams }>
    expect(page.props.beneficiaryId).toBe('BEN-009')
    expect(page.props.searchParams.get('status')).toBe('rejected')
  })
})