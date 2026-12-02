'use client'

import { useTranslation } from 'react-i18next'

import { SelectField } from '../../../shared/ui/field.tsx'
import { navigate } from '../../../framework/navigation.ts'
import { buttonClasses } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { PageHeader } from '../../../shared/ui/page-header.tsx'
import { StatusBadge } from '../../../shared/ui/status-badge.tsx'
import { TEST_OPERATIONS } from '../server/page.tsx'

export function OperationWithoutId() {
  const { t } = useTranslation()
  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const operationId = e.target.value
    if (operationId) {
      navigate(`/operacoes?operationId=${encodeURIComponent(operationId)}`)
    }
  }

  return (
    <section className='flex flex-col gap-space-lg'>
      <PageHeader
        eyebrow={t('operations.eyebrow')}
        title={t('operations.title')}
        description={t('operations.description')}
      />
      <Card className='flex flex-col gap-space-md p-space-lg'>
        <StatusBadge tone='neutral'>{t('operations.stateUnknown')}</StatusBadge>
        <p className='max-w-[64ch] text-body-md text-text-secondary'>{t('operations.missingOperation')}</p>
        <SelectField
          id='operationSelect'
          label={t('operations.selectOperation')}
          placeholder={t('operations.selectOperationPlaceholder')}
          options={TEST_OPERATIONS}
          onChange={handleSelect}
        />
        <p className='text-body-sm text-text-secondary'>{t('operations.selectHint')}</p>
        <a href='/portabilidade' className={buttonClasses({ variant: 'primary' })}>
          {t('operations.create')}
        </a>
      </Card>
    </section>
  )
}