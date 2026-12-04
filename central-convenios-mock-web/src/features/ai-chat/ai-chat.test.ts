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
})
