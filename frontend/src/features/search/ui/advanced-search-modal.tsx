import { useTranslation } from 'react-i18next'

import { Button } from '../../../shared/ui/button.tsx'
import { TextField } from '../../../shared/ui/field.tsx'

type AdvancedSearchValues = {
  readonly code: string
  readonly cpf: string
  readonly name: string
  readonly activeAuthorizationOnly: boolean
}

type AdvancedSearchModalProps = {
  readonly open: boolean
  readonly values: AdvancedSearchValues
  readonly onChange: (values: AdvancedSearchValues) => void
  readonly onSubmit: (values: AdvancedSearchValues) => void
  readonly onClose: () => void
  readonly submitting: boolean
}

/** The advanced search: code, CPF, name, plus the authorization filter. */
export function AdvancedSearchModal({
  open,
  values,
  onChange,
  onSubmit,
  onClose,
  submitting,
}: AdvancedSearchModalProps) {
  const { t } = useTranslation()

  if (!open) return null

  return (
    <>
      {/* Backdrop: clicks outside close the modal, no focus trap. */}
      <div
        aria-hidden='true'
        className='fixed inset-0 z-[60] bg-surface-base/80 backdrop-blur-sm'
        onClick={onClose}
      />
      <section
        aria-modal='true'
        role='dialog'
        aria-labelledby='advanced-search-title'
        className='fixed left-[50%] top-[50%] z-[70] -translate-x-1/2 -translate-y-1/2 w-full max-w-[440px] rounded-lg border border-border-prominent bg-surface-raised p-space-lg shadow-2xl focus:outline-none'
      >
        <header className='flex flex-col gap-space-sm'>
          <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
            {t('search.advanced.title')}
          </span>
          <h2 className='text-headline-md text-text-primary' id='advanced-search-title'>
            {t('search.advanced.title')}
          </h2>
        </header>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit(values)
          }}
          className='flex flex-col gap-space-md mt-space-md'
        >
          <TextField
            id='advanced-code'
            label={t('search.advanced.code')}
            value={values.code}
            onChange={(event) =>
              onChange({ ...values, code: event.target.value })
            }
          />
          <TextField
            id='advanced-cpf'
            label={t('search.advanced.cpf')}
            value={values.cpf}
            onChange={(event) =>
              onChange({ ...values, cpf: event.target.value })
            }
          />
          <TextField
            id='advanced-name'
            label={t('search.advanced.name')}
            value={values.name}
            onChange={(event) =>
              onChange({ ...values, name: event.target.value })
            }
          />
          <div className='flex items-center gap-space-sm'>
            <input
              id='advanced-active-only'
              type='checkbox'
              checked={values.activeAuthorizationOnly}
              onChange={(event) =>
                onChange({
                  ...values,
                  activeAuthorizationOnly: event.target.checked,
                })
              }
              className='rounded border-border-subtle bg-surface-base text-primary focus-visible:ring-2 focus-visible:ring-primary'
            />
            <label htmlFor='advanced-active-only' className='text-body-sm text-text-secondary cursor-pointer'>
              {t('search.advanced.activeOnly')}
            </label>
          </div>

          <div className='flex flex-wrap items-center justify-end gap-space-md mt-space-sm'>
            <Button type='button' variant='secondary' onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type='submit' loading={submitting} disabled={submitting}>
              {t('search.advanced.submit')}
            </Button>
          </div>
        </form>
      </section>
    </>
  )
}
