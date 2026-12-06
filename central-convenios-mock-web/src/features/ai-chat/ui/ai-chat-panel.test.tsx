import { fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { AiChatPanel } from './ai-chat-panel.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { server } from '../../../test/mocks/server.ts'
import { sessionStore } from '../session-store.ts'

const API_LIST = 'http://localhost:8080/api/v1/portability-operations'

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

const messages = () => screen.getByTestId('ai-chat-messages')

const renderPanel = () =>
  render(
    <I18nProvider>
      <QueryProvider>
        <AiChatPanel />
      </QueryProvider>
    </I18nProvider>,
  )

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  sessionStore.clear()
})
afterAll(() => server.close())

describe('AiChatPanel', () => {
  it('opens the docked panel, moves the focus to the input and shows the greeting (FR-02, FR-12)', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()

    // Closed: floating button with the panel title.
    const openButton = screen.getByLabelText('Abrir atendimento')
    expect(openButton).toBeInTheDocument()
    expect(openButton).not.toHaveAttribute('aria-label', /mensagem não lida/)

    fireEvent.click(openButton)

    // Focus moves to the input on open.
    const input = screen.getByPlaceholderText('Escreva sua dúvida…')
    await waitFor(() => expect(input).toHaveFocus())

    // The greeting names the beneficiary and counts operations in progress.
    await waitFor(() =>
      expect(
        within(messages()).getByText(
          /Olá! Estou aqui para ajudar com as operações de BEN-001\. 1 operação em andamento/,
        ),
      ).toBeInTheDocument(),
    )

    // The polite live region exists for screen readers (FR-12).
    expect(document.querySelector('[aria-live="polite"]')).not.toBeNull()
  })

  it('renders all the quick-reply chips', () => {
    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))

    for (const label of [
      'Falar com atendente',
      'Baixar comprovante',
      'Nova portabilidade',
      'Ver trilha desta operação',
      'O que significa PENDENTE?',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('hands the conversation to the human channel and silences the assistant (FR-06)', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(
        within(messages()).getByText(/1 operação em andamento/),
      ).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByText('Falar com atendente'))

    await waitFor(() =>
      expect(
        within(messages()).getAllByText(/Um atendente assumiu esta conversa/)
          .length,
      ).toBeGreaterThanOrEqual(1),
    )
    expect(
      document.querySelector('[aria-live="polite"]')?.textContent,
    ).toContain('Um atendente assumiu esta conversa')
    expect(
      screen.getByPlaceholderText('Escreva sua dúvida…'),
    ).toBeDisabled()
  })

  it('answers a question and cites the source in the message', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(
        within(messages()).getByText(/1 operação em andamento/),
      ).toBeInTheDocument(),
    )

    fireEvent.input(screen.getByPlaceholderText('Escreva sua dúvida…'), {
      target: { value: 'qual o status da PRT-20261128-0001?' },
    })
    fireEvent.keyDown(screen.getByPlaceholderText('Escreva sua dúvida…'), {
      key: 'Enter',
      code: 'Enter',
    })

    const formatted = new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date('2026-11-28T10:00:05Z'))

    const expectedSource = `Segundo a operação PRT-20261128-0001, atualizada em ${formatted}.`

    // Announced by the live region and shown in the assistant bubble (FR-12).
    await waitFor(() =>
      expect(
        within(messages()).getAllByText(/A operação PRT-20261128-0001 está em andamento/),
      ).toHaveLength(2),
    )
    // The source line is rendered as its own paragraph inside the bubble.
    await waitFor(() =>
      expect(
        within(messages()).getByText((content, element) =>
          element?.nodeName === 'P' && content === expectedSource,
        ),
      ).toBeInTheDocument(),
    )
  })

  it('greets without a name when the session has no beneficiary', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))

    await waitFor(() =>
      expect(
        within(messages()).getByText(/Posso ajudar com as operações do seu beneficiário/),
      ).toBeInTheDocument(),
    )
  })

  it('greets without the count when the operations cannot be read at all', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    // The services are asleep: the read cannot even reach the API.
    server.use(http.get(API_LIST, () => HttpResponse.error()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))

    // The greeting still names the beneficiary; it says nothing it could
    // not read — no count is invented.
    await waitFor(() =>
      expect(
        within(messages()).getByText(/Olá! Estou aqui para ajudar com as operações de BEN-001/),
      ).toBeInTheDocument(),
    )
    expect(within(messages()).queryByText(/operação em andamento/)).not.toBeInTheDocument()
  })

  it('sends nothing when the reader wrote nothing', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(within(messages()).getByText(/1 operação em andamento/)).toBeInTheDocument(),
    )

    const before = within(messages()).getAllByText(/./).length
    fireEvent.keyDown(screen.getByPlaceholderText('Escreva sua dúvida…'), {
      key: 'Enter',
      code: 'Enter',
    })

    // An empty message is not a message: nothing is appended to the trail.
    expect(within(messages()).getAllByText(/./).length).toBe(before)
  })

  it('carries the reader to a new portability instead of answering it', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(within(messages()).getByText(/1 operação em andamento/)).toBeInTheDocument(),
    )
    const before = within(messages()).getAllByText(/./).length

    // The chip carries the reader away: the assistant does not answer it.
    fireEvent.click(screen.getByText('Nova portabilidade'))

    expect(within(messages()).getAllByText(/./).length).toBe(before)
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument()
  })

  it('opens the panel a second time without greeting again', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(within(messages()).getByText(/1 operação em andamento/)).toBeInTheDocument(),
    )
    const greetings = within(messages()).getAllByText(/Olá!/).length

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))

    // The conversation of the tab is kept: no second greeting.
    await waitFor(() =>
      expect(within(messages()).getAllByText(/Olá!/).length).toBe(greetings),
    )
  })

  it('sends nothing while the assistant is still answering', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(within(messages()).getByText(/1 operação em andamento/)).toBeInTheDocument(),
    )

    const input = screen.getByPlaceholderText('Escreva sua dúvida…')
    fireEvent.input(input, { target: { value: 'primeira pergunta' } })
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })
    // The answer has not come back yet: a second send is not a second
    // message — the trail keeps one turn of the reader per question.
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })

    await waitFor(() =>
      expect(
        within(messages()).getAllByText('primeira pergunta'),
      ).toHaveLength(1),
    )
  })

  it('carries the reader away from the trail chip when an operation is in context', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    sessionStore.setCurrentOperationId('OP-1')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(within(messages()).getByText(/1 operação em andamento/)).toBeInTheDocument(),
    )

    // The operation in context can have a receipt: the chip works, and the
    // trail chip carries the reader away instead of asking.
    expect(screen.getByText('Baixar comprovante').closest('button')).toBeEnabled()
    const before = within(messages()).getAllByText(/./).length
    fireEvent.click(screen.getByText('Ver trilha desta operação'))
    fireEvent.click(screen.getByText('Baixar comprovante'))
    expect(within(messages()).getAllByText(/./).length).toBe(before)
  })

  it('silences the quick replies once the human channel takes over', async () => {
    sessionStore.setBeneficiaryId('BEN-001')
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(within(messages()).getByText(/1 operação em andamento/)).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Falar com atendente' }))

    // The human channel takes over only after the answer comes back.
    await waitFor(() =>
      expect(screen.getByPlaceholderText('Escreva sua dúvida…')).toBeDisabled(),
    )

    // The conversation belongs to a human now: no more quick replies.
    expect(screen.queryByText('O que significa PENDENTE?')).not.toBeInTheDocument()
    expect(screen.queryByText('Nova portabilidade')).not.toBeInTheDocument()
  })

  it('carries the reader away without a session beneficiary too', async () => {
    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(
        within(messages()).getByText(/Posso ajudar com as operações do seu beneficiário/),
      ).toBeInTheDocument(),
    )
    const before = within(messages()).getAllByText(/./).length

    fireEvent.click(screen.getByText('Nova portabilidade'))

    // No beneficiary to name: the chip still carries the reader away.
    expect(within(messages()).getAllByText(/./).length).toBe(before)
  })

  it('explains what a status means when the reader asks for it', async () => {
    server.use(http.get(API_LIST, () => pendingList()))

    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(
        within(messages()).getByText(/Posso ajudar com as operações do seu beneficiário/),
      ).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByText('O que significa PENDENTE?'))

    await waitFor(() =>
      expect(
        within(messages()).getByText(/Em andamento: a Central está confirmando a operação/),
      ).toBeInTheDocument(),
    )
  })

  it('talks about the trail and the receipt when there is no operation in context', async () => {
    renderPanel()
    fireEvent.click(screen.getByLabelText('Abrir atendimento'))
    await waitFor(() =>
      expect(
        within(messages()).getByText(/Posso ajudar com as operações do seu beneficiário/),
      ).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByText('Ver trilha desta operação'))
    await waitFor(() =>
      expect(
        within(messages()).getAllByText(/A trilha da operação está na tela de Auditoria/)
          .length,
      ).toBeGreaterThanOrEqual(2),
    )

    fireEvent.click(screen.getByText('Baixar comprovante'))

    // Without an operation in context the chips explain where the trail
    // and the receipt live, instead of pretending to open them. Each
    // answer is said twice: in the bubble and in the live region (FR-12).
    await waitFor(() => {
      // The answer is on the screen for the eye (the bubble) and for the
      // ear (the live region), and registered in the audit trail.
      expect(
        within(messages()).getAllByText(/A trilha da operação está na tela de Auditoria/).length,
      ).toBeGreaterThanOrEqual(2)
      expect(
        within(messages()).getAllByText(/O comprovante é o mesmo PDF da tela de operações/)
          .length,
      ).toBeGreaterThanOrEqual(2)
    })
  })
})
