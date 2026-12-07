import type { ReactElement } from 'react'

import { StatusBadge, type StatusTone } from '../shared/ui/status-badge.tsx'
import type { Translator } from '../shared/i18n/server.ts'

/**
 * The four steps of the portability, always visible.
 *
 * The reader never wonders what comes next: the flow is one row of four
 * steps — authorize, choose the installments, the receiving account, follow
 * the operation — and each one carries its rule in a single sentence. The
 * step in progress wears the accent colour, the ones behind it wear the
 * check, the ones ahead stay quiet.
 *
 * It is a server component on purpose: there is no state, no effect and no
 * context here, so any screen — the home, the authorization, the agenda —
 * renders it where the reader is, and the page that mounts it decides which
 * step is the current one.
 */

export type GuidedFlowStepKey = 'authorize' | 'installments' | 'account' | 'track'

type StepDefinition = {
  readonly key: GuidedFlowStepKey
  readonly href: string
  readonly label: string
  readonly rule: string
  readonly note: string
}

/** The four steps, in the order the flow runs. */
const STEPS: readonly StepDefinition[] = [
  {
    key: 'authorize',
    href: '/autorizacao',
    label: 'guidedFlow.stepAuthorize',
    rule: 'guidedFlow.stepAuthorizeRule',
    note: 'guidedFlow.stepAuthorizeNote',
  },
  {
    key: 'installments',
    href: '/agenda',
    label: 'guidedFlow.stepInstallments',
    rule: 'guidedFlow.stepInstallmentsRule',
    note: 'guidedFlow.stepInstallmentsNote',
  },
  {
    key: 'account',
    href: '/portabilidade',
    label: 'guidedFlow.stepAccount',
    rule: 'guidedFlow.stepAccountRule',
    note: 'guidedFlow.stepAccountNote',
  },
  {
    key: 'track',
    href: '/operacoes',
    label: 'guidedFlow.stepTrack',
    rule: 'guidedFlow.stepTrackRule',
    note: 'guidedFlow.stepTrackNote',
  },
]

export type GuidedFlowProps = {
  readonly t: Translator
  /**
   * The step in progress, zero-based: 0 is the consent, 3 is the follow-up.
   * Everything before it counts as concluded, everything after it waits.
   */
  readonly currentStep: number
  readonly className?: string
}

/** What a step is, from the point of view of the reader. */
type StepState = 'done' | 'current' | 'pending'

const stateOf = (index: number, currentStep: number): StepState =>
  index < currentStep ? 'done' : index === currentStep ? 'current' : 'pending'

/**
 * The palette of a step. Colour is never written here: every value is a
 * token of `theme.css`, and the only accent on the screen is the one of the
 * step in progress — lime means "this is the action".
 */
const TONES: Record<StepState, { readonly border: string; readonly index: string; readonly status: StatusTone }> = {
  done: {
    border: 'border-border-subtle bg-surface-raised hover:border-secondary/40',
    index: 'text-secondary',
    status: 'success',
  },
  current: {
    border: 'border-primary bg-surface-raised',
    index: 'text-primary',
    status: 'progress',
  },
  pending: {
    border: 'border-border-subtle bg-surface-raised hover:border-border-prominent',
    index: 'text-text-muted',
    status: 'neutral',
  },
}

/** Two digits, the way the design numbers the steps: 01, 02, 03, 04. */
const pad = (value: number): string => String(value).padStart(2, '0')

/** One line drawing per step. Decorative: the word next to it names the step. */
const DRAWINGS: Record<GuidedFlowStepKey, ReactElement> = {
  // A padlock: the consent is what opens the rest.
  authorize: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="1.5" />
      <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
    </>
  ),
  // A calculator: the selection is arithmetic, not guesswork.
  installments: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M8.5 7.5h7" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
    </>
  ),
  // A bank: where the money lands.
  account: (
    <>
      <path d="M4 10 12 4l8 6" />
      <path d="M6.5 10v8M10 10v8M14 10v8M17.5 10v8" />
      <path d="M4 18.5h16" />
    </>
  ),
  // A loop: the operation is followed until the Central answers.
  track: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4v4.5h-4.5" />
    </>
  ),
}

function StepDrawing({ step, className }: { readonly step: GuidedFlowStepKey; readonly className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {DRAWINGS[step]}
    </svg>
  )
}

/**
 * The stepper of the flow.
 *
 * Keyboard first: every step is a link, so Tab walks the four of them in
 * order and Enter goes to the screen of that step. The current one is the
 * only element carrying `aria-current="step"`, which is what a screen reader
 * announces as the current step — and the check of a concluded step is
 * decoration, because the word "Concluída" already says it.
 */
export function GuidedFlow({ t, currentStep, className }: GuidedFlowProps) {
  const total = STEPS.length
  const current = Math.min(Math.max(currentStep, 0), total - 1)

  return (
    <nav
      aria-label={t('guidedFlow.label')}
      className={['flex flex-col gap-space-md', className].filter(Boolean).join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-space-sm border-b border-border-subtle pb-space-sm">
        <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
          {t('guidedFlow.label')}
          <span className="text-text-muted"> · {t('guidedFlow.flow')}</span>
        </p>
        <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted">
          {t('guidedFlow.counter')} {pad(current + 1)} / {pad(total)}
        </p>
      </div>

      <ol className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => {
          const state = stateOf(index, current)
          const palette = TONES[state]

          return (
            <li key={step.href}>
              <a
                href={step.href}
                aria-current={state === 'current' ? 'step' : undefined}
                className={[
                  // The card is the target: on a phone the whole tile is the
                  // thumb's landing zone, and it is never below 44px.
                  'flex min-h-11 flex-col gap-space-sm rounded-lg border p-space-lg',
                  'transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  palette.border,
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-space-sm">
                  <span className={['font-mono text-headline-sm', palette.index].join(' ')}>
                    {state === 'done' ? <span aria-hidden="true">✓</span> : pad(index + 1)}
                  </span>
                  <StatusBadge tone={palette.status}>
                    {state === 'done'
                      ? t('guidedFlow.done')
                      : state === 'current'
                        ? t('guidedFlow.current')
                        : t('guidedFlow.pending')}
                  </StatusBadge>
                </div>

                <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-primary">
                  {t(step.label)}
                </p>
                <p className="text-body-md text-text-secondary">{t(step.rule)}</p>

                <span aria-hidden="true" className="mt-auto block h-px w-full bg-border-subtle" />

                <div className="flex items-center justify-between gap-space-sm">
                  <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted">
                    {t(step.note)}
                  </p>
                  <StepDrawing step={step.key} className={['size-5 shrink-0', palette.index].join(' ')} />
                </div>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}