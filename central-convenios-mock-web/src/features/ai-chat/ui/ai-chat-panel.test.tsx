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
})
