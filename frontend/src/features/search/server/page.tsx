import type { Translator } from '../../../shared/i18n/server.ts'
import { JourneyStepper } from '../../../shared/ui/journey-stepper.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { SearchForm } from '../ui/search-form.tsx'

/** The beneficiary search: the landing of the journey without login. */
export function SearchPage({ t }: { t: Translator }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <JourneyStepper t={t} current={1} />
      <PageHeader
        eyebrow={t('search.results.title')}
        title={t('search.pageTitle')}
        description={t('search.field.placeholder')}
      />
      <SearchForm />
    </section>
  )
}
