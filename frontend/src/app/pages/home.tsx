import { Badge } from '../../shared/ui/badge.tsx'
import { buttonClasses } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import type { Translator } from '../../shared/i18n/server.ts'

/**
 * The landing page of the platform: one message, one action and the guarantees
 * the system makes. Everything else is noise.
 */

/**
 * One guarantee, stated in one sentence.
 *
 * There is no number on this page: the landing page used to show three
 * invented metrics ("12 active operations", "94% confirmation"), and a
 * dashboard that does not read the database is a lie with a percentage sign.
 * The home states what the system guarantees — each statement is verifiable in
 * the code, in the contract or in the database.
 */
function GuaranteeCard({ title, body }: { title: string; body: string }) {
  return (
    <Card className="flex flex-col gap-space-sm p-space-lg">
      <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
        {title}
      </p>
      <p className="text-body-md text-text-secondary">{body}</p>
    </Card>
  )
}

export function HomePage({ t }: { t: Translator }) {
  return (
    <section className="flex flex-col gap-space-2xl md:gap-space-3xl">
      {/* A `div`, not a `header`: the shell already owns the banner, and two
          banners on one page confuse the landmarks a screen reader lists. */}
      <div className="flex flex-col gap-space-md">
        <Badge tone="highlight">{t('home.eyebrow')}</Badge>
        <h1 className="text-display-hero-mobile md:text-display-hero">{t('home.title')}</h1>
        <p className="max-w-[64ch] text-body-lg text-text-secondary">{t('home.subtitle')}</p>
        <div className="flex flex-wrap items-center gap-space-md">
          {/* The calls to action are links, not buttons: they navigate. A
              button that changes the address lies to the keyboard and to the
              screen reader. */}
          <a href="/autorizacao" className={buttonClasses({ variant: 'primary' })}>
            {t('home.ctaNew')}
          </a>
          <a href="/auditoria" className={buttonClasses({ variant: 'secondary' })}>
            {t('home.ctaAudit')}
          </a>
        </div>
      </div>

      <div className="flex flex-col gap-space-md">
        <h2 className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
          {t('home.guarantees')}
        </h2>
        <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-3">
          <GuaranteeCard
            title={t('home.guaranteeConsent')}
            body={t('home.guaranteeConsentBody')}
          />
          <GuaranteeCard
            title={t('home.guaranteeIdempotency')}
            body={t('home.guaranteeIdempotencyBody')}
          />
          <GuaranteeCard
            title={t('home.guaranteeAudit')}
            body={t('home.guaranteeAuditBody')}
          />
        </div>
      </div>

      <Card className="flex flex-col gap-space-sm p-space-lg">
        <p className="font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary">
          {t('home.systemState')}
        </p>
        <p className="text-body-md text-text-secondary">{t('home.systemStateBody')}</p>
      </Card>
    </section>
  )
}
