import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { createTranslator } from '../../shared/i18n/server.ts'
import { assistantOf, type Translator } from './assistant.ts'
import { sessionStore } from './session-store.ts'
import { server } from '../../test/mocks/server.ts'

const API_LIST = 'http://localhost:8080/api/v1/portability-operations'

/** The translator of the tests: the catalog lookup plus {{key}} interpolation. */
const t: Translator = (key, opts) => {
  let message = createTranslator('pt-BR')(key)
  if (opts !== undefined) {
    for (const [name, value] of Object.entries(opts)) {
      message = message.replace(new RegExp(`{{${name}}}`, 'g'), String(value))
    }
  }
  return message
}

const pendingList = (): ReturnType<typeof HttpResponse.json> =>
  HttpResponse.json({
    page: 0,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    items: [
      {
        operationId: 'OP-1',
        protocol: 'PRT-20261128-0001',
        beneficiaryId: 'BEN-001',
        status: 'PENDING',
        totalAmount: 750,
        updatedAt: '2026-11-28T10:00:05Z',
      },
    ],
  })

const completedList = (): ReturnType<typeof HttpResponse.json> =>
  HttpResponse.json({
    page: 0,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    items: [
      {
        operationId: 'OP-2',
        protocol: 'PRT-20261123-0001',
        beneficiaryId: 'BEN-001',
        status: 'COMPLETED',
        totalAmount: 750,
        updatedAt: '2026-11-28T10:00:11Z',
      },
    ],
  })

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  sessionStore.clear()
})
afterAll(() => server.close())

describe('assistant over operation data', () => {
  it('AC-01 — answers the status of an operation by protocol, citing the data', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da PRT-20261128-0001?')

    expect(answer.intent).toBe('status')
    expect(answer.protocol).toBe('PRT-20261128-0001')
    expect(answer.text).toContain('PRT-20261128-0001')
    expect(answer.text).toContain('em andamento')
    expect(answer.text).toContain('a Central está confirmando a operação')
    const formatted = new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date('2026-11-28T10:00:05Z'))
    expect(answer.sources).toHaveLength(1)
    expect(answer.sources[0]).toBe(
      `Segundo a operação PRT-20261128-0001, atualizada em ${formatted}.`,
    )
  })

  it('does not invent values when the protocol is unknown', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da PRT-99999999-9999?')

    expect(answer.intent).toBe('status')
    expect(answer.text).toContain('Não encontrei a operação com o protocolo PRT-99999999-9999')
    expect(answer.sources).toHaveLength(0)
  })

  it('answers about the operation in context (FR-04)', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    sessionStore.setBeneficiaryId('BEN-001')
    sessionStore.setCurrentOperationId('OP-1')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da minha operação?')

    expect(answer.intent).toBe('status')
    expect(answer.protocol).toBe('PRT-20261128-0001')
    expect(answer.text).toContain('em andamento')
  })

  it('explains what a status means', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('o que significa PENDENTE?')

    expect(answer.intent).toBe('meaning')
    expect(answer.text).toContain('Em andamento: a Central está confirmando a operação')
  })

  it('AC-02 — declines financial questions and offers the human channel (GR-01)', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('vale a pena portar?')

    expect(answer.intent).toBe('refusal')
    expect(answer.text).toBe(
      'Não posso orientar decisões financeiras. Posso mostrar os dados da operação ou te encaminhar a um atendente.',
    )
  })

  it('declines what is not in the data and offers the human fallback (GR-04)', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual a taxa de câmbio da operação?')

    expect(answer.intent).toBe('refusal')
    expect(answer.text).toContain('Não tenho essa informação nos dados da operação.')
    expect(answer.text).toContain('Quer falar com um atendente?')
  })

  it('hands the conversation to the human channel and silences the assistant (FR-06)', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('falar com atendente')

    expect(answer.intent).toBe('human')
    expect(answer.handoff).toBe(true)
    expect(answer.text).toBe(
      'Um atendente assumiu esta conversa. O assistente de IA está em pausa.',
    )
  })

  it('tells which protocol to ask about when none is in context', async () => {
    sessionStore.clear()
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da operação?')

    expect(answer.intent).toBe('status')
    expect(answer.text).toContain('Informe o protocolo')
  })

  it('never promises approval for a pending operation (GR-03)', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('minha operação vai ser aprovada?')

    expect(answer.intent).toBe('refusal')
    expect(answer.text).not.toMatch(/aprovad|contrato|liberado/i)
  })

  it('counts completed operations as not in progress', async () => {
    server.use(http.get(API_LIST, () => completedList()))

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da PRT-20261123-0001?')

    expect(answer.text).toContain('concluída')
    expect(answer.text).not.toContain('prazo prometido')
  })

  it('offers the new portability of the session beneficiary', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('quero fazer uma nova portabilidade')

    expect(answer.intent).toBe('newPortability')
    expect(answer.text).toContain('BEN-001')
  })

  it('offers the new portability of the beneficiary the message names', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('nova portabilidade para BEN-002')

    expect(answer.intent).toBe('newPortability')
    // The identifier is echoed as the reader wrote... in the lower case
    // the matcher reads it back.
    expect(answer.text).toMatch(/ben-002/i)
  })

  it('asks for the beneficiary when the new portability names none', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('quero uma nova portabilidade')

    expect(answer.intent).toBe('newPortability')
    expect(answer.text).toContain('Informe o beneficiário para iniciar uma nova portabilidade.')
  })

  it('explains where the receipt lives', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('como baixo o comprovante?')

    expect(answer.intent).toBe('receipt')
    expect(answer.text).toContain('comprovante é o mesmo PDF da tela de operações')
  })

  it('explains where the trail lives', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('onde vejo a trilha de auditoria?')

    expect(answer.intent).toBe('trail')
    expect(answer.text).toContain('trilha da operação está na tela de Auditoria')
  })

  it('lists the statuses it can explain when the message names none', async () => {
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('o que significa esse status?')

    expect(answer.intent).toBe('meaning')
    expect(answer.text).toContain('Posso explicar o significado de cada status')
  })

  it('names the next step of an operation the platform is retrying', async () => {
    server.use(
      http.get(API_LIST, () =>
        HttpResponse.json({
          page: 0,
          size: 20,
          totalElements: 1,
          totalPages: 1,
          items: [
            {
              operationId: 'OP-3',
              protocol: 'PRT-20261128-0003',
              beneficiaryId: 'BEN-001',
              status: 'INTEGRATION_ERROR',
              totalAmount: 750,
              updatedAt: '2026-11-28T10:00:05Z',
            },
          ],
        }),
      ),
    )

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da PRT-20261128-0003?')

    // A resumable error is described as such: the platform retries it.
    expect(answer.text).toContain('a integração com a Central falhou e será retomada')
    expect(answer.text).not.toContain('chat.statusMeaning')
  })

  it('says the protocol is unknown when the beneficiary has no operations at all', async () => {
    server.use(http.get(API_LIST, () => pendingList()))
    sessionStore.clear()

    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da PRT-20261128-0001?')

    expect(answer.intent).toBe('status')
    expect(answer.text).toContain('Não encontrei a operação com o protocolo')
  })

  it('says the protocol is unknown when the operations cannot be read', async () => {
    server.use(
      http.get(API_LIST, () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Falha interna.',
            locale: 'pt-BR',
            timestamp: '2026-11-28T10:00:05Z',
            path: '/api/v1/portability-operations',
            details: [],
          },
          { status: 500 },
        ),
      ),
    )

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da PRT-20261128-0001?')

    // Nothing to read is nothing to answer about: the refusal names it.
    expect(answer.intent).toBe('status')
    expect(answer.text).toContain('Não encontrei a operação com o protocolo')
  })

  it('says the context was lost when the operation in context is gone', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    sessionStore.setBeneficiaryId('BEN-001')
    sessionStore.setCurrentOperationId('OP-GONE')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da minha operação?')

    expect(answer.intent).toBe('status')
    expect(answer.text).toContain('A operação em contexto não pôde ser consultada.')
  })

  it('describes the next step of every state the operation can be in', async () => {
    const statuses = ['CREATED', 'PENDING', 'CONFIRMED', 'COMPLETED', 'REJECTED']
    const items = statuses.map((status, index) => ({
      operationId: `OP-${index}`,
      protocol: `PRT-20261128-000${index}`,
      beneficiaryId: 'BEN-001',
      status,
      totalAmount: 750,
      updatedAt: '2026-11-28T10:00:05Z',
    }))
    server.use(http.get(API_LIST, () => HttpResponse.json({ items, page: 0, size: 20, totalElements: items.length, totalPages: 1 })))

    sessionStore.setBeneficiaryId('BEN-001')
    const assistant = assistantOf('pt-BR', t)

    const nextSteps: Record<string, string> = {
      'PRT-20261128-0000': 'aguardar a confirmação da Central',
      'PRT-20261128-0001': 'não há prazo prometido',
      'PRT-20261128-0002': 'a conclusão será registrada em seguida',
      'PRT-20261128-0003': 'nenhuma ação é necessária',
      'PRT-20261128-0004': 'solicite uma nova portabilidade',
    }

    for (const [protocol, step] of Object.entries(nextSteps)) {
      const answer = await assistant.answer(`qual o status da ${protocol}?`)
      expect(answer.intent).toBe('status')
      expect(answer.text).toContain(step)
    }
  })

  it('never invents a protocol when the operation carries none', async () => {
    server.use(
      http.get(API_LIST, () =>
        HttpResponse.json({
          page: 0,
          size: 20,
          totalElements: 1,
          totalPages: 1,
          items: [
            {
              operationId: 'OP-4',
              protocol: null,
              beneficiaryId: 'BEN-001',
              status: 'PENDING',
              totalAmount: 750,
              updatedAt: '2026-11-28T10:00:05Z',
            },
          ],
        }),
      ),
    )

    sessionStore.setBeneficiaryId('BEN-001')
    sessionStore.setCurrentOperationId('OP-4')
    const assistant = assistantOf('pt-BR', t)

    const answer = await assistant.answer('qual o status da minha operação?')

    expect(answer.protocol).toBeUndefined()
    expect(answer.text).toContain('sem protocolo')
    expect(answer.text).toContain('A operação está')
  })
})
