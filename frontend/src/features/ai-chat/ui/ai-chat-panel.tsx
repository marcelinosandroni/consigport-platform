'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Button, buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { assistantOf, type AssistantAnswer, isTerminalStatus } from '../assistant.ts'
import { appendAuditEntry, getAuditEntries } from '../audit-log.ts'
import { sessionStore } from '../session-store.ts'

/**
 * The docked chat panel: fixed at the bottom-right of the app shell, available
 * on every screen. It answers from the session's real operation data, offers
 * quick replies as chips, hands the conversation to a human channel when
 * asked, and registers every turn for audit.
 *
 * Dark only: every colour comes from the Matrix tokens, no hex literal here.
 */

type Message = {
  readonly id: string
  readonly direction: 'user' | 'assistant' | 'system'
  readonly text: string
  readonly protocol?: string
  readonly sources: readonly string[]
}

export function AiChatPanel() {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const translator = (key: string, opts?: Record<string, string | number>): string =>
    opts === undefined ? t(key) : t(key, opts)

  const assistant = assistantOf(locale, translator)
  const session = sessionStore.get()

  const [open, setOpen] = useState(false)
  const [handoff, setHandoff] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [unread, setUnread] = useState(0)
  const [operationsCount, setOperationsCount] = useState<number | undefined>(undefined)
  const [contextOperationId, setContextOperationId] = useState<string | undefined>(undefined)
  const [messages, setMessages] = useState<Message[]>([])

  const inputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = (): void => {
    void messagesEndRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'end',
    })
  }

  const appendMessage = (message: Message): void => {
    setMessages((current: Message[]) => [...current, message])
    appendAuditEntry({
      direction: message.direction,
      text: message.text,
      protocol: message.protocol,
      sources: message.sources,
    })
  }

  /** Opens the panel: focus goes straight to the input (FR-12) and the
   *  greeting names the beneficiary of the session (FR-02). */
  const openPanel = async (): Promise<void> => {
    setOpen(true)
    setUnread(0)
    if (messages.length === 0) {
      await loadGreeting()
    }
    void inputRef.current?.focus()
  }

  const closePanel = (): void => setOpen(false)

  /** The first thing the reader sees: the beneficiary and how many of their
   *  operations are in progress (FR-02). */
  const loadGreeting = async (): Promise<void> => {
    let count: number | undefined
    try {
      const operations = await assistant.listOperations()
      count = operations.filter(
        (operation: { readonly status: string }) =>
          !isTerminalStatus(operation.status),
      ).length
    } catch {
      count = undefined
    }
    setOperationsCount(count)

    if (session.beneficiaryId === undefined) {
      appendMessage({
        id: crypto.randomUUID(),
        direction: 'assistant',
        text: t('chat.noBeneficiary'),
        sources: [],
      })
      return
    }

    appendMessage({
      id: crypto.randomUUID(),
      direction: 'assistant',
      text: count === undefined
        ? t('chat.greeting', { beneficiary: session.beneficiaryId })
        : `${t('chat.greeting', { beneficiary: session.beneficiaryId })} ${t(
            'chat.inProgress',
            { count },
          )}`,
      sources: [],
    })
  }

  /** The answer the assistant gave: announced to screen readers. */
  const answerLiveRef = useRef<HTMLDivElement | null>(null)

  const announce = (text: string): void => {
    if (answerLiveRef.current !== null) {
      answerLiveRef.current.textContent = text
    }
  }

  const send = async (text: string): Promise<void> => {
    if (text.trim().length === 0 || loading) return
    setInputValue('')
    setLoading(true)

    appendMessage({
      id: crypto.randomUUID(),
      direction: 'user',
      text,
      sources: [],
    })
    scrollToBottom()

    if (handoff) {
      appendMessage({
        id: crypto.randomUUID(),
        direction: 'system',
        text: t('chat.handoff.body'),
        sources: [],
      })
      announce(t('chat.handoff.body'))
      setLoading(false)
      return
    }

    let answer: AssistantAnswer
    try {
      answer = await assistant.answer(text)
    } catch {
      answer = {
        text: t('chat.refusal.noData'),
        sources: [],
        intent: 'refusal',
      }
    }

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      direction: 'assistant',
      text: answer.text,
      protocol: answer.protocol,
      sources: answer.sources,
    }
    appendMessage(assistantMessage)
    announce(answer.text)

    if (answer.operationId !== undefined) {
      setContextOperationId(answer.operationId)
    }

    if (answer.handoff === true) {
      setHandoff(true)
      setMessages((current: Message[]) => [
        ...current,
        {
          id: crypto.randomUUID(),
          direction: 'system',
          text: t('chat.handoff.title'),
          sources: [],
        },
      ])
    }

    setLoading(false)
    scrollToBottom()
  }

  const onChip = (intent: string): void => {
    switch (intent) {
      case 'human':
        send(t('chat.quick.human'))
        break
      case 'trail': {
        const operationId = contextOperationId ?? session.operationId
        if (operationId !== undefined) {
          void (window.location.assign(`/auditoria?operationId=${encodeURIComponent(operationId)}`))
        } else {
          send(t('chat.trail.about'))
        }
        break
      }
      case 'receipt': {
        const operationId = contextOperationId ?? session.operationId
        if (operationId === undefined) {
          send(t('chat.receipt.about'))
          break
        }
        // The receipt is the same PDF as the operations screen: the chip
        // navigates there so the reader downloads exactly that file.
        void (window.location.assign(
          `/operacoes?operationId=${encodeURIComponent(operationId)}`,
        ))
        break
      }
      case 'newPortability': {
        const beneficiary = session.beneficiaryId
        void (window.location.assign(
          beneficiary === undefined
            ? '/portabilidade'
            : `/portabilidade?beneficiaryId=${encodeURIComponent(beneficiary)}`,
        ))
        break
      }
      case 'meaningPending':
        send(t('chat.quick.meaningPending'))
        break
      default:
        send(intent)
    }
  }

  const chipDisabled = (intent: string): boolean => {
    if (intent === 'receipt') {
      const operationId = contextOperationId ?? session.operationId
      if (operationId === undefined) return false
    }
    return handoff
  }

  useEffect(() => {
    if (!open) return
    void inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (handoff) {
      void inputRef.current?.blur()
    }
  }, [handoff])

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      send(inputValue)
    }
  }

  const entries = getAuditEntries()

  return (
    <>
      {/* Closed: the floating button that opens the docked panel. */}
      {!open && (
        <button
          aria-label={t('chat.open')}
          className={buttonClasses({ variant: 'primary' })}
          onClick={openPanel}
        >
          <span aria-hidden={true}>{t('chat.title')}</span>
          {unread > 0 && (
            <span
              aria-label={t('chat.unread', { count: unread })}
              className='ml-space-xs inline-flex min-h-6 items-center rounded-full bg-on-primary px-space-md text-xs font-semibold text-on-primary'
            >
              {unread}
            </span>
          )}
        </button>
      )}

      {/* Open: the docked panel, bottom-right, above the shell. */}
      {open && (
        <div className='ai-chat-panel flex flex-col z-[60]'>
          <Card className='flex flex-col h-full border-border-prominent shadow-[0_0_32px_rgba(0,0,0,0.6)]'>
            <div className='flex items-center justify-between gap-space-sm p-space-md border-b border-border-subtle bg-surface-raised'>
              <h2 className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-primary'>
                {t('chat.title')}
              </h2>
              <Button variant='ghost' onClick={closePanel}>
                {t('chat.close')}
              </Button>
            </div>

            <div
              data-testid='ai-chat-messages'
              className='flex-1 overflow-y-auto p-space-md space-y-space-md'
            >
              {/* Announced to screen readers when the assistant answers (FR-12). */}
              <div
                ref={answerLiveRef}
                aria-live='polite'
                className='visually-hidden'
              />

              {handoff && (
                <div className='flex flex-col items-center gap-space-sm rounded border border-error-container bg-error-container/10 p-space-md text-error'>
                  <p className='font-mono text-label-mono uppercase tracking-[0.06em]'>
                    {t('chat.handoff.title')}
                  </p>
                  <p className='text-body-sm text-text-primary'>
                    {t('chat.handoff.body')}
                  </p>
                </div>
              )}

              {!handoff && session.beneficiaryId === undefined && operationsCount === undefined && (
                <p className='text-body-sm text-text-secondary'>
                  {t('chat.noBeneficiary')}
                </p>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={[
                    'flex gap-space-sm',
                    message.direction === 'user' ? 'justify-end' : 'justify-start',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'max-w-[80%] rounded border p-space-sm text-body-sm leading-relaxed',
                      message.direction === 'user'
                        ? 'bg-primary/10 border-primary/20 text-text-primary'
                        : message.direction === 'system'
                          ? 'bg-surface-container border-border-subtle text-text-secondary italic'
                          : 'bg-surface-container text-text-primary',
                    ].join(' ')}
                  >
                    {message.text}
                    {message.direction === 'assistant' && message.sources.length > 0 && (
                      <p className='mt-space-xs font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                        {message.sources.join(' ')}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick replies: the three most common intents, plus context. */}
            {!handoff && (
              <div className='flex flex-wrap gap-space-xs p-space-sm border-t border-border-subtle bg-surface-raised'>
                <Button
                  variant='secondary'
                  
                  onClick={() => onChip('human')}
                  disabled={handoff}
                  className='flex-1'
                >
                  {t('chat.quick.human')}
                </Button>
                <Button
                  variant='secondary'
                  
                  onClick={() => onChip('receipt')}
                  disabled={chipDisabled('receipt')}
                  title={chipDisabled('receipt') ? t('chat.tooltip.receiptDisabled') : undefined}
                  className='flex-1'
                >
                  {t('chat.quick.receipt')}
                </Button>
                <Button
                  variant='secondary'
                  
                  onClick={() => onChip('newPortability')}
                  disabled={handoff}
                  className='flex-1'
                >
                  {t('chat.quick.newPortability')}
                </Button>
                <Button
                  variant='ghost'
                  
                  onClick={() => onChip('trail')}
                  disabled={handoff}
                  className='flex-1'
                >
                  {t('chat.quick.trail')}
                </Button>
                <Button
                  variant='ghost'
                  
                  onClick={() => onChip('meaningPending')}
                  disabled={handoff}
                  className='flex-1'
                >
                  {t('chat.quick.meaningPending')}
                </Button>
              </div>
            )}

            <div className='flex gap-space-sm p-space-sm border-t border-border-subtle bg-surface-raised'>
              <input
                ref={inputRef}
                disabled={handoff}
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t('chat.input.placeholder')}
                className='flex-1 min-h-11 rounded border border-border-subtle bg-surface-base px-space-md text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50'
              />
              <Button
                variant='primary'
                disabled={handoff || loading || inputValue.trim().length === 0}
                loading={loading}
                onClick={() => send(inputValue)}
              >
                {loading ? t('chat.sending') : t('common.next')}
              </Button>
            </div>

            {/* The trail of this conversation, registered for audit. */}
            <details className='mt-space-md p-space-sm border border-border-subtle bg-surface-container'>
              <summary className='font-mono text-label-mono uppercase tracking-[0.06em] cursor-pointer'>
                {t('chat.audit.title')}
              </summary>
              <div className='mt-space-sm space-y-space-xs'>
                {entries.length === 0 ? (
                  <p className='text-body-sm text-text-muted'>{t('chat.audit.empty')}</p>
                ) : (
                  entries.map((entry) => (
                    <div
                      key={entry.id}
                      className='flex flex-col gap-space-xs'
                    >
                      <div className='flex items-baseline gap-space-xs'>
                        <span
                          className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'
                        >
                          {entry.direction === 'user'
                            ? t('chat.audit.user')
                            : entry.direction === 'assistant'
                              ? t('chat.audit.assistant')
                              : t('chat.audit.system')}
                        </span>
                        <span className='font-mono text-label-mono text-text-muted'>
                          {new Date(entry.timestamp).toLocaleString(locale, {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className='text-body-sm text-text-primary'>{entry.text}</p>
                      {entry.protocol !== undefined && (
                        <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                          Protocolo: {entry.protocol}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </details>
          </Card>
        </div>
      )}
    </>
  )
}
