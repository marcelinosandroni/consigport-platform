import { useEffect, useState } from 'react'

import { type Beneficiario, type Convenio, ApiError } from '../lib/api'

/* Máscara de CPF: 000.000.000-00, aplicada enquanto o operador digita. */
function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9)
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
}

type BeneficiarioFormProps = {
  open: boolean
  convenios: Convenio[]
  beneficiario?: Beneficiario | null // quando presente, abre em modo edição
  onSave: (payload: {
    id: string
    name: string
    cpf: string
    convenioIds: string[]
  }) => Promise<void>
  onClose: () => void
  submitting: boolean
}

/* Modal de cadastro e edição de beneficiário (ID, nome, CPF mascarado, convênios). */
export function BeneficiarioForm({
  open,
  convenios,
  beneficiario,
  onSave,
  onClose,
  submitting,
}: BeneficiarioFormProps) {
  const [form, setForm] = useState({
    id: beneficiario?.id ?? '',
    name: beneficiario?.name ?? '',
    cpf: beneficiario?.cpf ?? '',
    convenioIds: beneficiario?.convenioIds?.slice() ?? [],
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [globalError, setGlobalError] = useState<string | null>(null)

  const isNew = !beneficiario

  useEffect(() => {
    setGlobalError(null)
    setErrors({})
  }, [beneficiario?.id])

  if (!open) {
    return null
  }

  const toggleConvenio = (id: string) => {
    setForm((prev) =>
      prev.convenioIds.includes(id)
        ? { ...prev, convenioIds: prev.convenioIds.filter((x) => x !== id) }
        : { ...prev, convenioIds: [...prev.convenioIds, id] },
    )
  }

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    if (!form.id.trim()) next.id = 'O identificador é obrigatório.'
    if (!form.name.trim()) next.name = 'O nome é obrigatório.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setGlobalError(null)
    if (!validate()) return
    try {
      await onSave({
        id: form.id.trim(),
        name: form.name.trim(),
        cpf: form.cpf.trim(),
        convenioIds: form.convenioIds,
      })
      onClose()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.body) {
        try {
          const erro = JSON.parse(error.body) as { codigo?: string; mensagem?: string }
          setGlobalError(erro.mensagem ?? 'Conflito ao salvar o beneficiário.')
        } catch {
          setGlobalError('Conflito ao salvar o beneficiário.')
        }
      } else {
        setGlobalError('Não foi possível salvar o beneficiário. Tente novamente.')
      }
    }
  }

  return (
    <>
      <div
        className='fixed inset-0 z-50 flex items-center justify-center'
        aria-hidden='true'
      >
        <div className='absolute inset-0 bg-black/60 backdrop-blur-sm' />
      </div>
      <div
        className='fixed inset-0 z-50 flex items-center justify-center p-gutter'
      >
        <form
          onSubmit={handleSubmit}
          className='bg-surface-overlay border border-border-prominent rounded-lg p-space-md w-full max-w-md text-text-primary shadow-lg'
        >
          <h2 className='text-headline-md font-sans mb-space-md'>
            {isNew ? 'Novo beneficiário' : 'Editar beneficiário'}
          </h2>

          {globalError && (
            <p className='text-sm text-error mb-space-md' role='alert'>
              {globalError}
            </p>
          )}

          <div className='space-y-space-md'>
            <div>
              <label
                htmlFor='beneficiary-id'
                className='flex items-center gap-space-xs mb-space-xs text-label-mono uppercase tracking-[0.06em] text-text-secondary'
              >
                Identificador
                {isNew ? null : <span className='text-text-muted'> (não pode ser alterado)</span>}
              </label>
              <input
                id='beneficiary-id'
                name='id'
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={!isNew}
                required
                autoFocus
                className='block w-full rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-text-primary placeholder:text-text-muted focus:border-primary transition-colors'
                placeholder='BEN-100'
              />
              {errors.id && (
                <p className='text-xs text-error mt-space-xs' role='alert'>
                  {errors.id}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor='beneficiary-name'
                className='block mb-space-xs text-label-mono uppercase tracking-[0.06em] text-text-secondary'
              >
                Nome completo
              </label>
              <input
                id='beneficiary-name'
                name='name'
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className='block w-full rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-text-primary placeholder:text-text-muted focus:border-primary transition-colors'
                placeholder='Maria Oliveira Santos'
              />
              {errors.name && (
                <p className='text-xs text-error mt-space-xs' role='alert'>
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor='beneficiary-cpf'
                className='block mb-space-xs text-label-mono uppercase tracking-[0.06em] text-text-secondary'
              >
                CPF
              </label>
              <input
                id='beneficiary-cpf'
                name='cpf'
                value={form.cpf}
                onChange={(e) => setForm({ ...form, cpf: maskCpf(e.target.value) })}
                className='block w-full rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-text-primary font-mono focus:border-primary transition-colors'
                placeholder='000.000.000-00'
              />
            </div>

            <div>
              <label
                className='block mb-space-xs text-label-mono uppercase tracking-[0.06em] text-text-secondary'
              >
                Convênios
              </label>
              <div className='grid grid-cols-2 gap-space-sm'>
                {convenios.map((c) => {
                  const selected = form.convenioIds.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      type='button'
                      onClick={() => toggleConvenio(c.id)}
                      aria-pressed={selected}
                      className={`rounded border px-space-sm py-space-xs text-xs font-mono transition-colors ${
                        selected
                          ? 'bg-primary/10 border-primary/40 text-primary hover:bg-primary/20'
                          : 'border-border-subtle bg-surface-container text-text-secondary hover:bg-surface-bright hover:border-border-prominent'
                      }`}
                    >
                      {c.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className='mt-space-lg flex flex-row-reverse gap-space-sm'>
            <button
              type='button'
              onClick={onClose}
              className='border border-border-subtle bg-transparent px-space-md py-space-xs rounded text-text-primary hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors'
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type='submit'
              className='bg-primary text-on-primary px-space-md py-space-xs rounded text-label-mono uppercase tracking-[0.06em] hover:bg-primary-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary disabled:opacity-50 disabled:cursor-not-allowed'
              disabled={submitting}
            >
              {isNew ? 'Cadastrar' : 'Atualizar'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
