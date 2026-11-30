import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { AuditContent } from './page.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'
import { server } from '../../../test/mocks/server.ts'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const t = createTranslator('pt-BR')

const renderAudit = async (operationId: string) => {
  const content = await AuditContent({ operationId, locale: 'pt-BR', t })
  return render(content)
}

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

  it('says that no event can be edited or deleted', async () => {
    await renderAudit('OP-1')

    expect(
      screen.getByText(
        'A trilha é imutável: nenhum evento pode ser editado ou excluído. Em estrita conformidade com a Resolução BACEN.',
      ),
    ).toBeInTheDocument()
  })

  it('exports the trail it shows, and only what it shows', async () => {
    await renderAudit('OP-1')

    const download = screen.getByRole('link', { name: 'Exportar trilha (JSON)' })

    expect(download.getAttribute('href')?.startsWith('data:application/json')).toBe(true)
    expect(download).toHaveAttribute('download', 'trilha-OP-1.json')

    // The exported file carries the real events of the operation: the same
    // ones the timeline renders, and nothing invented.
    const href = download.getAttribute('href') ?? ''
    const exported = JSON.parse(decodeURIComponent(href.replace(/^data:application\/json;charset=utf-8,/, '')))
    expect(exported.operationId).toBe('OP-1')
    expect(exported.events).toHaveLength(5)
    expect(exported.events[0].eventType).toBe('OPERATION_CREATED')
  })

  it('offers no way to edit or delete an event', async () => {
    await renderAudit('OP-1')

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('falls back to the waking shell when the API does not answer in time', async () => {
    server.use(
      http.get('http://localhost:8080/api/v1/portability-operations/:operationId/events', async () => {
        await new Promise((resolve) => setTimeout(resolve, 60_000))
        return HttpResponse.json({})
      }),
    )

    await renderAudit('OP-1')

    // The screen never goes blank: it says the service is waking, offers the
    // way out, and the shape of the trail is already there.
    expect(
      screen.getByText('O serviço está acordando; a trilha de eventos aparece em instantes.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tentar de novo' })).toHaveAttribute(
      'href',
      '/auditoria?operationId=OP-1',
    )
    expect(screen.getByText('Sequência cronológica')).toBeInTheDocument()
  })
})
