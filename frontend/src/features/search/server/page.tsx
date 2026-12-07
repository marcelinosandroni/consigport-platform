import type { Translator } from '../../../shared/i18n/server.ts'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { SearchForm } from '../ui/search-form.tsx'

/** The beneficiary search: the landing of the journey without login. */
export function SearchPage({ t }: { t: Translator }) {
  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('search.results.title')}
        title={t('search.field.label')}
        description={t('search.field.placeholder')}
      />
      <SearchForm />
    </section>
  )
}
