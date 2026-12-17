import { JourneyStepper } from '../../../shared/ui/journey-stepper.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import type { Translator } from '../../../shared/i18n/server.ts'
import { AuthorizationForm } from '../ui/authorization-form.tsx'

/**
 * The consent page.
 *
 * A Server Component: it renders the shell of the journey and hands the form
 * to the client leaf. The page itself holds no state and fetches nothing.
 */
export function AuthorizationPage({
  t,
  defaultBeneficiaryId,
}: { t: Translator; defaultBeneficiaryId?: string }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <JourneyStepper t={t} current={2} />
      <PageHeader
        eyebrow={t('authorization.eyebrow')}
        title={t('authorization.title')}
        description={t('authorization.description')}
      />

      <div className='grid grid-cols-1 items-start gap-space-lg lg:grid-cols-[minmax(0,1fr)_340px]'>
        <AuthorizationForm defaultBeneficiaryId={defaultBeneficiaryId} />

        <aside className='flex flex-col gap-space-md'>
          <div className='flex flex-col gap-space-sm rounded-lg border border-border-subtle bg-surface-raised p-space-md'>
            <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
              {t('authorization.asideTitle')}
            </p>
            <ol className='flex flex-col gap-space-sm'>
              <li className='text-body-sm text-text-secondary'>
                <span className='mr-1 font-mono text-text-muted'>01</span>
                {t('authorization.aside1')}
              </li>
              <li className='text-body-sm text-text-secondary'>
                <span className='mr-1 font-mono text-text-muted'>02</span>
                {t('authorization.aside2')}
              </li>
              <li className='text-body-sm text-text-secondary'>
                <span className='mr-1 font-mono text-text-muted'>03</span>
                {t('authorization.aside3')}
              </li>
            </ol>
          </div>

          <div className='flex items-start gap-space-sm rounded border border-border-subtle bg-surface-raised p-space-sm'>
            <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>LGPD</span>
            <span className='text-body-sm text-text-secondary'>{t('authorization.lgpdNote')}</span>
          </div>
        </aside>
      </div>
    </section>
  )
}
