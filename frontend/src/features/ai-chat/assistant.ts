/**
 * The assistant of the chat: an answer composed over the data the frontend
 * already reads, and nothing more.
 *
 * It performs no backend mutation and calls no Central endpoint: the same
 * read-only routes the screens already use. When a fact is not in the data,
 * the answer is "não tenho essa informação" plus the human channel — never a
 * guess (GR-02, GR-04). It never promises approval, never estimates savings,
 * never interprets margin rules (GR-01, GR-03).
 */

import { createApiClient, resolveApiBaseUrl, type ApiClient } from '../../shared/api/client.ts'
import type { SupportedLocale } from '../../shared/i18n/locales.ts'
import { sessionStore } from './session-store.ts'

export type AssistantIntent =
  | 'status'
  | 'meaning'
  | 'nextStep'
  | 'trail'
  | 'receipt'
  | 'human'
  | 'newPortability'
  | 'refusal'
  | 'unknown'

export type AssistantAnswer = {
  readonly text: string
  readonly sources: readonly string[]
  readonly intent: AssistantIntent
  /** The protocol the answer is about, when there is one. */
  readonly protocol?: string
  /** The operation the answer is about, when there is one. */
  readonly operationId?: string
  /** True when the assistant must stop replying until a human takes over. */
  readonly handoff?: boolean
}

type Translator = (key: string, opts?: Record<string, string | number>) => string

export type { Translator }

const TERMINAL_STATUSES = ['COMPLETED', 'REJECTED']

export const isTerminalStatus = (status: string): boolean =>
  TERMINAL_STATUSES.includes(status)

/** The stable protocol the Central returns: `PRT-20261128-0001` (any case). */
const PROTOCOL = /PRT-\d{8}-\d+/i

/** A beneficiary id the screens already use: `BEN-001` (any case). */
const BENEFICIARY = /BEN-[A-Za-z0-9]+/i

const lower = (text: string): string => text.toLocaleLowerCase('pt-BR')

const containsAny = (text: string, words: readonly string[]): boolean =>
  words.some((word) => text.includes(word))

const STATUS_WORDS: Record<string, string> = {
  pending: 'PENDING',
  pendente: 'PENDING',
  'em andamento': 'PENDING',
  andamento: 'PENDING',
  created: 'CREATED',
  criada: 'CREATED',
  confirmed: 'CONFIRMED',
  confirmada: 'CONFIRMED',
  completed: 'COMPLETED',
  concluída: 'COMPLETED',
  concluida: 'COMPLETED',
  finalizada: 'COMPLETED',
  rejected: 'REJECTED',
  rejeitada: 'REJECTED',
  'integration error': 'INTEGRATION_ERROR',
  'erro de integração': 'INTEGRATION_ERROR',
  'falha de integração': 'INTEGRATION_ERROR',
}

const isFinancialQuestion = (text: string): boolean =>
  containsAny(text, [
    'vale a pena',
    'econom',
    'margem',
    'devo ',
    'deveria ',
    'conselho',
    'recomenda',
    'qual o melhor',
  ])

const isStatusQuestion = (text: string): boolean =>
  containsAny(text, ['status', 'situação', 'situacao', 'andamento', 'está em', 'esta em'])

const isMeaningQuestion = (text: string): boolean =>
  containsAny(text, ['significa', 'significado', 'o que é', 'o que e', 'o que quer dizer'])

const isTrailQuestion = (text: string): boolean =>
  containsAny(text, ['trilha', 'auditoria', 'o que aconteceu', 'histórico', 'historico'])

const isReceiptQuestion = (text: string): boolean =>
  containsAny(text, ['comprovante', 'recibo', 'baixar', 'pdf'])

const isHumanRequest = (text: string): boolean =>
  containsAny(text, ['atendente', 'humano', 'canal humano', 'falar com'])

const isNewPortabilityRequest = (text: string): boolean =>
  containsAny(text, ['nova portabilidade'])

const mentionedStatus = (text: string): string | undefined => {
  for (const [word, status] of Object.entries(STATUS_WORDS)) {
    if (text.includes(word)) return status
  }
  return undefined
}

const mentionedProtocol = (text: string): string | undefined => {
  const match = PROTOCOL.exec(text)
  return match === null ? undefined : match[0]
}

const mentionedBeneficiary = (text: string): string | undefined => {
  const match = BENEFICIARY.exec(text)
  return match === null ? undefined : match[0]
}

/** The shape the assistant needs of an operation summary. */
type OperationView = {
  readonly operationId: string
  readonly protocol: string | null
  readonly beneficiaryId: string
  readonly status: string
  readonly totalAmount: number
  readonly updatedAt: string
}

/**
 * Composes one answer over one operation.
 *
 * Every claim cites the data source: the protocol and the last update time
 * read from the endpoints (FR-10). No status, date, protocol or value is
 * invented (GR-02). No ETA is given: the states of the asynchronous
 * confirmation are described, never a date the system does not compute
 * (GR-03).
 */
/** The catalog slug of a status: `INTEGRATION_ERROR` → `integrationerror`. */
const statusSlug = (status: string): string => status.toLowerCase().replace(/_/g, '')

const answerAboutOperation = (
  operation: OperationView,
  t: Translator,
  locale: SupportedLocale,
): AssistantAnswer => {
  const statusKey = `chat.statusMeaning.${statusSlug(operation.status)}` as
    | 'chat.statusMeaning.created'
    | 'chat.statusMeaning.pending'
    | 'chat.statusMeaning.confirmed'
    | 'chat.statusMeaning.completed'
    | 'chat.statusMeaning.rejected'
    | 'chat.statusMeaning.integrationerror'
    | (string & {})
  const meaning = t(statusKey, { status: operation.status })
  const labelKey = `chat.statusLabel.${statusSlug(operation.status)}` as string
  const label = t(labelKey, { status: operation.status })
  const formatted = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(operation.updatedAt))
  const source = t('chat.source', {
    protocol: operation.protocol ?? 'sem protocolo',
    when: formatted,
  })
  const nextStep = nextStepText(operation.status, t)
  const statusSentence =
    operation.protocol === null
      ? `A operação está ${label}.`
      : `A operação ${operation.protocol} está ${label}.`
  const text = `${statusSentence} ${meaning} ${nextStep} ${source}`
  return {
    text,
    sources: [source],
    intent: 'status',
    protocol: operation.protocol ?? undefined,
    operationId: operation.operationId,
  }
}

const nextStepText = (status: string, t: Translator): string => {
  switch (status) {
    case 'CREATED':
      return t('chat.nextStep.created')
    case 'PENDING':
      return t('chat.nextStep.pending')
    case 'CONFIRMED':
      return t('chat.nextStep.confirmed')
    case 'COMPLETED':
      return t('chat.nextStep.completed')
    case 'REJECTED':
      return t('chat.nextStep.rejected')
    case 'INTEGRATION_ERROR':
      return t('chat.nextStep.integrationError')
    default:
      return t('chat.nextStep.unknown')
  }
}

/**
 * The answer the assistant gives to one message of the reader.
 *
 * The assistant is stateless: the panel keeps the history, the store keeps
 * the session, and this function only turns a message into an answer over
 * the data the API returns.
 */
export class Assistant {
  readonly api: ApiClient
  readonly locale: SupportedLocale
  readonly t: Translator
  readonly beneficiaryId?: string
  readonly operationId?: string

  constructor(
    locale: SupportedLocale,
    t: Translator,
    beneficiaryId?: string,
    operationId?: string,
  ) {
    this.locale = locale
    this.t = t
    this.beneficiaryId = beneficiaryId
    this.operationId = operationId
    this.api = createApiClient(resolveApiBaseUrl(), locale)
  }

  /** Asks the assistant a question of the reader. */
  async answer(message: string): Promise<AssistantAnswer> {
    const text = message.trim()
    const messageText = lower(text)

    if (isHumanRequest(messageText)) {
      return {
        text: this.t('chat.handoff.body'),
        sources: [],
        intent: 'human',
        handoff: true,
      }
    }

    if (isNewPortabilityRequest(messageText)) {
      const beneficiary = this.beneficiaryId ?? mentionedBeneficiary(messageText)
      return {
        text: beneficiary === undefined
          ? this.t('chat.newPortability.noBeneficiary')
          : this.t('chat.newPortability.confirm', { beneficiary }),
        sources: [],
        intent: 'newPortability',
      }
    }

    if (isReceiptQuestion(messageText)) {
      return {
        text: this.t('chat.receipt.about'),
        sources: [],
        intent: 'receipt',
      }
    }

    if (isTrailQuestion(messageText)) {
      return {
        text: this.t('chat.trail.about'),
        sources: [],
        intent: 'trail',
      }
    }

    if (isMeaningQuestion(messageText)) {
      const status = mentionedStatus(messageText)
      if (status === undefined) {
        return {
          text: this.t('chat.meaning.list'),
          sources: [],
          intent: 'meaning',
        }
      }
      return {
        text: this.t(`chat.statusMeaning.${status.toLowerCase()}`, { status }),
        sources: [],
        intent: 'meaning',
      }
    }

    const protocol = mentionedProtocol(text)
    if (protocol !== undefined) {
      return this.statusOfProtocol(protocol)
    }

    if (isStatusQuestion(messageText) || this.operationId !== undefined) {
      if (this.operationId !== undefined) {
        return this.statusOfOperation(this.operationId)
      }
      return {
        text: this.t('chat.status.whichProtocol'),
        sources: [],
        intent: 'status',
      }
    }

    if (isFinancialQuestion(messageText)) {
      return {
        text: this.t('chat.refusal.financial'),
        sources: [],
        intent: 'refusal',
      }
    }

    return {
      text: `${this.t('chat.refusal.noData')} ${this.t('chat.refusal.humanFallback')}`,
      sources: [],
      intent: 'refusal',
    }
  }

  /** Status of the operation the protocol names, among the beneficiary's operations. */
  async statusOfProtocol(protocol: string): Promise<AssistantAnswer> {
    const operation = await this.findOperationByProtocol(protocol)
    if (operation === undefined) {
      return {
        text: this.t('chat.status.notFound', { protocol }),
        sources: [],
        intent: 'status',
      }
    }
    return answerAboutOperation(operation, this.t, this.locale)
  }

  /** Status of the operation currently in context (FR-04). */
  async statusOfOperation(operationId: string): Promise<AssistantAnswer> {
    const operation = await this.findOperationById(operationId)
    if (operation === undefined) {
      return {
        text: this.t('chat.status.contextLost'),
        sources: [],
        intent: 'status',
      }
    }
    return answerAboutOperation(operation, this.t, this.locale)
  }

  /** All operations of the beneficiary, read from the public API.
   *
   * The list endpoint does not filter by beneficiary, so the filtering
   * happens here over the page the API returns.
   */
  async listOperations(): Promise<readonly OperationView[]> {
    if (this.beneficiaryId === undefined) {
      return []
    }
    const { data, error } = await this.api.GET(
      '/api/v1/portability-operations',
      {
        params: { query: {} },
      },
    )
    if (data === undefined || error !== undefined) {
      return []
    }
    return (data.items ?? []).filter(
      (operation) => operation.beneficiaryId === this.beneficiaryId,
    )
  }

  async findOperationByProtocol(protocol: string): Promise<OperationView | undefined> {
    const operations = await this.listOperations()
    return operations.find((operation) => operation.protocol === protocol)
  }

  async findOperationById(operationId: string): Promise<OperationView | undefined> {
    const operations = await this.listOperations()
    return operations.find((operation) => operation.operationId === operationId)
  }
}

/**
 * The assistant, bound to the current session: the beneficiary of the reader
 * and the operation they have open, when there are any.
 */
export const assistantOf = (
  locale: SupportedLocale,
  t: Translator,
): Assistant => {
  const session = sessionStore.get()
  return new Assistant(locale, t, session.beneficiaryId, session.operationId)
}
