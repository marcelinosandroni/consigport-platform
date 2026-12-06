import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { OperationContent, OperationPage } from './page.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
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

const renderOperation = async (operationId: string) => {
  const content = await OperationContent({ operationId, locale: 'pt-BR', t })

  return render(
    <I18nProvider>
      <QueryProvider>{content}</QueryProvider>
    </I18nProvider>,
  )
}

describe('OperationPage', () => {
  it('composes the shell of the panel around the content it was given', () => {
    // The page is a wiring module: it renders the shell of the panel and
    // hands the operation, the language and the translator inside it.
    const element = OperationPage({ operationId: 'OP-1', locale: 'en', t })

    expect(element).not.toBeNull()
    expect(element.props.t).toBe(t)
    const content = element.props.children
    expect(content.type).toBe(OperationContent)
    expect(content.props.operationId).toBe('OP-1')
    expect(content.props.locale).toBe('en')
  })
})

describe('OperationContent', () => {
  it('shows the operation read during the render', async () => {
    await renderOperation('OP-1')

    expect(screen.getByText('Em andamento')).toBeInTheDocument()
    expect(screen.getByText('PRT-20261128-0001')).toBeInTheDocument()
    expect(screen.getByText('ConsigPort')).toBeInTheDocument()
    expect(screen.getByText('2 parcelas')).toBeInTheDocument()
  })

  it('says when the operation does not exist', async () => {
    await renderOperation('OPERATION-UNKNOWN')

    expect(screen.getByText('A operação não existe.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Solicitar portabilidade' })).toHaveAttribute(
      'href',
      '/portabilidade',
    )
  })

  it('offers the retry when the query fails', async () => {
    server.use(
      http.get('http://localhost:8080/api/v1/portability-operations/:operationId', () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Falha interna.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:05Z',
            path: '/api/v1/portability-operations/OP-1',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    await renderOperation('OP-1')

    expect(screen.getByText('Algo quebrou do nosso lado. Tente de novo.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tentar de novo' })).toHaveAttribute(
      'href',
      '/operacoes?operationId=OP-1',
    )
  })

  it('asks the API in the language of the reader', async () => {
    let acceptLanguage: string | null = null

    server.events.on('request:start', ({ request }) => {
      if (request.method === 'GET') {
        acceptLanguage = request.headers.get('accept-language')
      }
    })

    await OperationContent({ operationId: 'OP-1', locale: 'es', t })

    expect(acceptLanguage).toBe('es')
  })

  it('draws the shell and keeps asking when the API is silent', async () => {
    // The services are asleep: the read times out, and the panel keeps its
    // shape — the browser takes over the asking (task 5.4).
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    await renderOperation('OP-1')

    expect(screen.getByText('Os dados chegam assim que os serviços acordam.')).toBeInTheDocument()
    expect(screen.queryByText('Em andamento')).not.toBeInTheDocument()
  })
})
