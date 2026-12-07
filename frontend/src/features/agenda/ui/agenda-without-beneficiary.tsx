'use client'

import { useTranslation } from 'react-i18next'

import { SelectField } from '../../../shared/ui/field.tsx'
import { navigate } from '../../../framework/navigation.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import { TEST_BENEFICIARIES } from '../server/page.tsx'

export function AgendaWithoutBeneficiary() {
  const { t } = useTranslation()
  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const beneficiaryId = e.target.value
    if (beneficiaryId) {
      navigate(`/agenda?beneficiaryId=${encodeURIComponent(beneficiaryId)}`)
    }
  }

  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('agenda.eyebrow')}
        title={t('agenda.title')}
        description={t('agenda.description')}
      />
      <Card className='flex flex-col gap-space-md p-space-lg'>
        <StatusBadge tone='neutral'>{t('agenda.stateUnknown')}</StatusBadge>
        <p className='max-w-[64ch] text-body-md text-text-secondary'>{t('agenda.missingBeneficiary')}</p>
        <SelectField
          id='beneficiarySelect'
          label={t('agenda.selectBeneficiary')}
          placeholder={t('agenda.selectBeneficiaryPlaceholder')}
          options={TEST_BENEFICIARIES}
          onChange={handleSelect}
        />
        <p className='text-body-sm text-text-secondary'>{t('agenda.selectHint')}</p>
        <a href='/autorizacao' className={buttonClasses({ variant: 'primary' })}>
          {t('agenda.authorize')}
        </a>
      </Card>
    </section>
  )
}