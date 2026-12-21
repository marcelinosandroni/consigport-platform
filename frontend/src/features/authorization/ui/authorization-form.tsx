'use client'

import { useEffect, useState } from 'react'
import { useActionState } from 'react'
import { useTranslation } from 'react-i18next'

import { registerAuthorization, type AuthorizationState } from '../actions.ts'
import { navigate } from '../../../framework/navigation.ts'
import {
  createApiClient,
  getApiLocale,
  readApi,
  resolveApiBaseUrl,
} from '../../../shared/api/client.ts'
import type { components } from '../../../shared/api/schema.ts'
import { useLocale } from '../../../shared/i18n/provider.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { ComboField, type ComboOption } from '../../../shared/ui/combo-field.tsx'

/**
 * The opt-in form.
 *
 * The island is the leaf: it owns the form, the pending state and the error,
 * and nothing else. The mutation itself belongs to the server action — the
 * browser never speaks to the API directly — and the form works without
 * JavaScript, because the action is the `action` of the form.
 *
 * Os dois campos aceitam digitação livre (o formulário continua funcionando
 * sem JS) e oferecem a lista do que já existe: o beneficiário em ordem
 * alfabética, o convênio deduzido dos beneficiários. Escolher um beneficiário
 * preenche o convênio dele — a jornada não deveria pedir duas vezes o que a
 * API já sabe.
 */

const INITIAL_STATE: AuthorizationState = { status: 'idle' }

type BeneficiarySummary = components['schemas']['BeneficiarySummary']
type BeneficiaryPage = components['schemas']['BeneficiaryPage']

const loadBeneficiaries = async (): Promise<readonly BeneficiarySummary[]> => {
  try {
    const client = createApiClient(resolveApiBaseUrl(), getApiLocale())
    const outcome = await readApi<BeneficiaryPage>((signal) =>
      client.GET('/api/v1/beneficiaries', {
        params: { query: { page: 0, size: 20 } },
        signal,
      }) as unknown as Promise<{
        data?: BeneficiaryPage
        error?: unknown
        response?: Response
      }>,
    )
    return outcome.kind === 'data' ? outcome.data.items : []
  } catch {
    // A lista é conveniência: sem ela o campo volta a ser digitação livre.
    return []
  }
}

export function AuthorizationForm({
  defaultBeneficiaryId,
}: { readonly defaultBeneficiaryId?: string } = {}) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const [state, formAction, pending] = useActionState(registerAuthorization, INITIAL_STATE)
  const [beneficiaries, setBeneficiaries] = useState<readonly BeneficiarySummary[]>([])
  const [beneficiaryId, setBeneficiaryId] = useState(defaultBeneficiaryId ?? '')
  const [agreementId, setAgreementId] = useState('')
  // O opt-in é explícito: desmarcado por padrão, e o envio só existe depois
  // que o titular marca. Consentimento pré-marcado não é consentimento.
  const [consented, setConsented] = useState(false)

  useEffect(() => {
    let alive = true
    void loadBeneficiaries().then((items) => {
      if (alive) setBeneficiaries(items)
    })
    return () => {
      alive = false
    }
  }, [])

  // O consentimento é registrado: a agenda é a próxima etapa da jornada.
  useEffect(() => {
    if (state.status === 'success' && state.beneficiaryId !== undefined) {
      const target = `/agenda?beneficiaryId=${encodeURIComponent(state.beneficiaryId)}`
      navigate(target)
    }
  }, [state])

  const failed = state.status === 'error'
  const fieldError = (field: string): string | undefined => {
    if (state.code === 'VALIDATION_ERROR') {
      return undefined
    }
    return state.fieldErrors?.find((error) => error.field === field)?.message
  }

  const formError =
    failed && state.code !== undefined
      ? t(`errors.${state.code}`, { defaultValue: state.message ?? '' })
      : undefined

  const beneficiaryOptions: ComboOption[] = beneficiaries.map((item) => ({
    value: item.beneficiaryId,
    label: item.name,
    hint: item.beneficiaryId,
  }))

  const agreementOptions: ComboOption[] = [
    ...new Set(beneficiaries.map((item) => item.agreementId)),
  ]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map((id) => ({ value: id, label: id, hint: t('authorization.agreementHint') }))

  return (
    <form action={formAction} className='flex flex-col gap-space-md'>
      <input type='hidden' name='locale' value={locale} />

      <ComboField
        id='beneficiaryId'
        name='beneficiaryId'
        label={t('authorization.beneficiaryId')}
        placeholder={t('authorization.beneficiaryIdPlaceholder')}
        required
        value={beneficiaryId}
        onChange={setBeneficiaryId}
        error={fieldError('beneficiaryId')}
        options={beneficiaryOptions}
        listLabel={t('authorization.beneficiaryList')}
        emptyQueryHint={t('authorization.beneficiaryEmptyHint')}
        onPick={(option) => {
          const chosen = beneficiaries.find((item) => item.beneficiaryId === option.value)
          if (chosen) setAgreementId(chosen.agreementId)
        }}
      />

      <ComboField
        id='agreementId'
        name='agreementId'
        label={t('authorization.agreementId')}
        placeholder={t('authorization.agreementIdPlaceholder')}
        required
        value={agreementId}
        onChange={setAgreementId}
        error={fieldError('agreementId')}
        options={agreementOptions}
        listLabel={t('authorization.agreementList')}
        emptyQueryHint={t('authorization.agreementEmptyHint')}
      />

      <label className='flex items-start gap-space-sm rounded border border-border-subtle bg-surface-raised p-space-md text-body-sm text-text-secondary'>
        <input
          type='checkbox'
          name='consent'
          required
          checked={consented}
          onChange={(event) => setConsented(event.target.checked)}
          className='mt-0.5 size-5 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
        />
        <span>{t('authorization.consentLabel')}</span>
      </label>

      {formError ? (
        <p role='alert' className='text-body-sm text-error'>
          {formError}
        </p>
      ) : null}

      {state.status === 'success' ? (
        <p role='status' className='text-body-sm text-secondary'>
          {state.created ? t('authorization.success') : t('authorization.replay')}
        </p>
      ) : null}

      <div className='flex flex-wrap items-center gap-space-md'>
        <Button type='submit' loading={pending} disabled={!consented} aria-disabled={!consented}>
          {pending ? t('authorization.submitting') : t('authorization.submit')}
        </Button>
      </div>
    </form>
  )
}
