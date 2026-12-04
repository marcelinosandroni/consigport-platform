import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { I18nProvider } from '../shared/i18n/provider.tsx'
import { resolveRoute } from './router.tsx'

const route = (path: string) => new URL(path, 'http://localhost')

function renderWithI18n(node: React.ReactNode) {
  return render(<I18nProvider>{node}</I18nProvider>)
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
})
