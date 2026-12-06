import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { AuditContent, AuditPage } from './page.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  vi.unstubAllGlobals()
})
afterAll(() => server.close())

const t = createTranslator('pt-BR')

const renderAudit = async (operationId: string) => {
  const content = await AuditContent({ operationId, locale: 'pt-BR', t })
  return render(<I18nProvider>{content}</I18nProvider>)
}

describe('AuditPage', () => {
  it('composes the shell of the trail around the content it was given', () => {
    // The page is a wiring module: it renders the shell of the trail and
    // hands the operation, the language and the translator inside it.
    const element = AuditPage({ operationId: 'OP-1', locale: 'es', t })

    expect(element).not.toBeNull()
    expect(element.props.t).toBe(t)
    const content = element.props.children
    expect(content.type).toBe(AuditContent)
    expect(content.props.operationId).toBe('OP-1')
    expect(content.props.locale).toBe('es')
  })
})

describe('AuditContent', () => {
  it('shows the trail of the operation', async () => {
    await renderAudit('OP-1')

    expect(screen.getByText('Operação criada')).toBeInTheDocument()
    expect(screen.getByText('Operação enviada')).toBeInTheDocument()
    expect(screen.getByText('Tentativa de consulta')).toBeInTheDocument()
    expect(screen.getByText('Operação confirmada')).toBeInTheDocument()
    expect(screen.getByText('Operação concluída')).toBeInTheDocument()
  })

  it('says when the operation has no events yet', async () => {
    await renderAudit('OPERATION-WITHOUT-EVENTS')

    expect(screen.getByText('A operação ainda não tem eventos.')).toBeInTheDocument()
  })

  it('says when the operation does not exist', async () => {
    await renderAudit('OPERATION-UNKNOWN')

    expect(screen.getByText('A operação não existe.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Solicitar portabilidade' })).toHaveAttribute(
      'href',
      '/portabilidade',
    )
  })

  it('offers the retry when the query fails', async () => {
    server.use(
      http.get('http://localhost:8080/api/v1/portability-operations/:operationId/events', () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Falha interna.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:05Z',
            path: '/api/v1/portability-operations/OP-1/events',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    await renderAudit('OP-1')

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tentar de novo' })).toHaveAttribute(
      'href',
      '/auditoria?operationId=OP-1',
    )
  })

  it('asks the API in the language of the reader', async () => {
    let acceptLanguage: string | null = null

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET') {
        acceptLanguage = request.headers.get('accept-language')
      }
    })

    await AuditContent({ operationId: 'OP-1', locale: 'es', t })

    expect(acceptLanguage).toBe('es')
  })

  it('draws the shell and keeps asking when the API is silent', async () => {
    // The services are asleep: the read times out, and the trail keeps its
    // shape — the browser takes over the asking (task 5.4).
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    await renderAudit('OP-1')

    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toBeInTheDocument()
    expect(screen.queryByText('Operação criada')).not.toBeInTheDocument()
  })
})
