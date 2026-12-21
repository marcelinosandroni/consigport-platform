import type { ReactNode } from 'react'

import { GuidedFlow } from '../guided-flow.tsx'
import { Badge } from '../../shared/ui/badge.tsx'
import { buttonClasses } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { StatusBadge } from '../../shared/ui/status-badge.tsx'
import type { Translator } from '../../shared/i18n/server.ts'

/**
 * The landing page: the single door of the platform.
 *
 * One message, one action, the flow of four steps and the three guarantees
 * the system makes. Everything else is noise. There is no number on this
 * page — the landing page used to show three invented metrics, and a screen
 * that does not read the database is a lie with a percentage sign. What the
 * page states instead is verifiable in the code, in the contract or in the
 * database.
 */

export type HomePageProps = {
  readonly t: Translator
  /**
   * The live state of the Central, when someone is watching it.
   *
   * The wake detector is not this page's job: whoever owns the health of the
   * API renders its notice here — asleep, waking up with the ETA, awake — and
   * the page shows the sentence below until that node exists. The default
   * therefore states the rule instead of pretending to know the state.
   */
  readonly systemState?: ReactNode
}

/** One guarantee, stated in one sentence, with the proof under it. */
function GuaranteeCard({
  title,
  body,
  note,
}: {
  readonly title: string
  readonly body: string
  readonly note: string
}) {
  return (
    <Card className="flex flex-col gap-space-sm p-space-lg">
      <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
        {title}
      </p>
      <p className="text-body-md text-text-secondary">{body}</p>
      <span aria-hidden="true" className="mt-auto block h-px w-full bg-border-subtle" />
      <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted">
        {note}
      </p>
    </Card>
  )
}

/**
 * A operação concluída, como vitrine.
 *
 * É o único bloco da landing que mostra o produto funcionando: protocolo,
 * estado terminal, a economia da portabilidade e a chave que impede envio
 * duplicado. Os números são de referência e a legenda diz isso — a página não
 * inventa métrica de produção (regra do §7 do DESIGN.md).
 */
function OperationPreview({ t }: { readonly t: Translator }) {
  const rows = [
    { label: t('home.previewInstallment'), value: 'R$ 1.480,00' },
    { label: t('home.previewNew'), value: 'R$ 1.137,20', accent: true },
    { label: t('home.previewSavings'), value: 'R$ 342,80', accent: true },
    { label: t('home.previewCet'), value: '1,85% → 1,19%' },
    { label: t('home.previewAccount'), value: 'Itaú · 1234 · 55678-9' },
  ]

  return (
    <Card data-demo="true" className="flex flex-col gap-space-md p-space-lg">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex flex-col">
          <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
            {t('home.previewTitle')}
          </p>
          <p className="font-mono text-body-sm text-text-primary">PRT-20261207-0001</p>
        </div>
        <StatusBadge tone="success">{t('home.previewStatus')}</StatusBadge>
      </div>

      <dl className="flex flex-col gap-space-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-space-md border-b border-border-subtle pb-space-xs last:border-0">
            <dt className="text-body-sm text-text-secondary">{row.label}</dt>
            <dd
              className={[
                'font-mono text-body-sm tabular-nums',
                row.accent ? 'text-secondary' : 'text-text-primary',
              ].join(' ')}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-space-sm rounded border border-primary/35 bg-primary/8 px-space-sm py-space-xs">
        <span className="font-mono text-label-mono uppercase tracking-[0.06em] text-primary">
          {t('home.previewIdem')}
        </span>
        <span className="font-mono text-body-sm text-text-primary">k10-3313274-0</span>
      </div>

      <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted">
        {t('home.previewNote')}
      </p>
    </Card>
  )
}

export function HomePage({ t, systemState }: HomePageProps) {
  return (
    <section className="flex flex-col gap-space-2xl md:gap-space-3xl">
      {/* A `div`, not a `header`: the shell already owns the banner, and two
          banners on one page confuse the landmarks a screen reader lists. */}
      <div className="grid grid-cols-1 items-center gap-space-xl lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col gap-space-md">
        <Badge tone="highlight">{t('home.eyebrow')}</Badge>
        <h1 className="max-w-[24ch] text-display-hero-mobile md:text-display-hero">{t('home.title')}</h1>
        <p className="max-w-[64ch] text-body-lg text-text-secondary">{t('home.subtitle')}</p>
        <div className="flex flex-wrap items-center gap-space-md">
          {/* The calls to action are links, not buttons: they navigate. A
              button that changes the address lies to the keyboard and to the
              screen reader. One primary per screen: the other action is a
              quiet anchor to the steps, not a second door. */}
          <a href='/busca' className={buttonClasses({ variant: 'primary' })}>
            {t('search.landing.cta')}
            <span aria-hidden='true'>→</span>
          </a>
          <a href="#etapas" className={buttonClasses({ variant: 'secondary' })}>
            {t('home.ctaHow')}
            <span aria-hidden="true">↓</span>
          </a>
        </div>
        </div>

        <OperationPreview t={t} />
      </div>

      {/* The flow, from the beginning: nobody has authorized anything yet, so
          the consent is the current step and the other three wait. */}
      <div id="etapas" className="scroll-mt-margin-desktop">
        <GuidedFlow t={t} currentStep={0} />
      </div>

      <div className="flex flex-col gap-space-md">
        <h2 className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
          {t('home.guarantees')}
        </h2>
        <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-3">
          <GuaranteeCard
            title={t('home.guaranteeConsent')}
            body={t('home.guaranteeConsentBody')}
            note={t('home.guaranteeConsentNote')}
          />
          <GuaranteeCard
            title={t('home.guaranteeIdempotency')}
            body={t('home.guaranteeIdempotencyBody')}
            note={t('home.guaranteeIdempotencyNote')}
          />
          <GuaranteeCard
            title={t('home.guaranteeAudit')}
            body={t('home.guaranteeAuditBody')}
            note={t('home.guaranteeAuditNote')}
          />
        </div>
      </div>

      <Card className="flex flex-col gap-space-sm p-space-lg">
        <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
          {t('home.systemState')}
        </p>
        {systemState ?? <p className="text-body-md text-text-secondary">{t('home.systemStateBody')}</p>}
      </Card>
    </section>
  )
}