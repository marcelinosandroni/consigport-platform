import { useCallback, useEffect, useMemo, useState } from 'react'

import { api, type Beneficiario, type Convenio, ApiError } from '../lib/api'
import { BeneficiarioForm } from './BeneficiarioForm'
import { ConfirmDialog } from './ConfirmDialog'

type Toast = { id: number; kind: 'success' | 'error'; message: string }

/* Cadastros de beneficiários do Payroll Hub: tabela filtrável, criação, edição,
 * exclusão guardada e reset de fixtures. Tudo em pt-BR, sobre o estado em memória
 * do mock da Central (endpoints {@code /_panel/*}). */
export function BeneficiariosPage() {
  const [beneficiarios, setBeneficiarios] = useState<Beneficiario[]>([])
  const [convenios, setConvenios] = useState<Convenio[]>([])
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')
  const [convenioFilter, setConvenioFilter] = useState<string>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Beneficiario | null>(null)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'submitting'>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [confirm, setConfirm] = useState<{
    kind: 'reset' | 'delete'
    id?: string
    title: string
    body: string
  } | null>(null)

  const conveniosMap = useMemo(() => new Map(convenios.map((c) => [c.id, c.name])), [convenios])
  const submitting = saveStatus === 'submitting'

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [lista, conveniosLista] = await Promise.all([
        api.listBeneficiarios(q || undefined, convenioFilter === 'all' ? undefined : convenioFilter),
        api.listConvenios(),
      ])
      setBeneficiarios(lista)
      setConvenios(conveniosLista)
    } catch {
      addToast('Não foi possível carregar os beneficiários.', 'error')
    } finally {
      setLoading(false)
    }
  }, [q, convenioFilter])

  useEffect(() => {
    load()
  }, [load])

  const addToast = (message: string, kind: Toast['kind']) => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, kind, message }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000)
  }

  const handleSave = async (payload: {
    id: string
    name: string
    cpf: string
    convenioIds: string[]
  }) => {
    setSaveError(null)
    setSaveStatus('submitting')
    try {
      if (editing) {
        await api.updateBeneficiario(editing.id, { ...payload, id: editing.id })
      } else {
        await api.createBeneficiario(payload)
      }
      setSaveStatus('idle')
      setModalOpen(false)
      setEditing(null)
      addToast(
        editing ? 'Beneficiário atualizado com sucesso.' : 'Beneficiário cadastrado com sucesso.',
        'success',
      )
      await load()
    } catch (error) {
      setSaveStatus('idle')
      let mensagem = 'Não foi possível salvar o beneficiário.'
      if (error instanceof ApiError && error.status === 409 && error.body) {
        try {
          const erro = JSON.parse(error.body) as { mensagem?: string }
          mensagem = erro.mensagem ?? mensagem
        } catch {
          // mantém a mensagem padrão
        }
      }
      setSaveError(mensagem)
      addToast(mensagem, 'error')
    }
  }

  const confirmDelete = (id: string) => {
    setConfirm({ kind: 'delete', id, title: 'Excluir beneficiário', body: `Tem certeza que deseja excluir o beneficiário "${id}"? Esta ação não pode ser desfeita.` })
  }

  const confirmReset = () => {
    setConfirm({
      kind: 'reset',
      title: 'Resetar fixtures',
      body: 'Isso restaurará os beneficiários (BEN-001, BEN-002, BEN-003, BEN-REJ, BEN-MARGIN, BEN-TIMEOUT), convênios (AGR-001..AGR-005) e parcelas às fixtures iniciais, e zerará as operações. Não pode ser desfeito. Continuar?',
    })
  }

  const handleConfirm = async () => {
    if (!confirm) return
    setConfirm(null)
    try {
      if (confirm.kind === 'reset') {
        await api.resetFixtures()
        addToast('Fixtures restauradas.', 'success')
      } else if (confirm.id) {
        await api.removeBeneficiario(confirm.id)
        addToast('Beneficiário removido com sucesso.', 'success')
      }
      await load()
    } catch (error) {
      let mensagem = 'Não foi possível completar a ação.'
      if (error instanceof ApiError && error.body) {
        try {
          const erro = JSON.parse(error.body) as { mensagem?: string }
          mensagem = erro.mensagem ?? mensagem
        } catch {
          // mantém a mensagem padrão
        }
      }
      addToast(mensagem, 'error')
    }
  }

  const filtered = useMemo(() => {
    const termo = q.toLowerCase()
    return beneficiarios.filter((b) => {
      const match =
        !termo ||
        b.id.toLowerCase().includes(termo) ||
        b.name.toLowerCase().includes(termo) ||
        b.cpf.toLowerCase().includes(termo)
      const porConvenio = convenioFilter === 'all' || b.convenioIds.includes(convenioFilter)
      return match && porConvenio
    })
  }, [beneficiarios, q, convenioFilter])

  const convenioTags = (ids: string[]) =>
    ids.map((id) => conveniosMap.get(id) ?? id).join(', ') || '—'

  return (
    <div className='space-y-space-lg'>
      {/* Toast area */}
      <div className='fixed top-0 right-0 z-60 p-gutter flex flex-col gap-space-sm pointer-events-none'>
        {toasts.map((t) => (
          <div
            key={t.id}
            className='pointer-events-auto bg-surface-raised border border-border-subtle rounded p-space-md text-text-primary text-body-sm shadow-lg min-w-[260px]'
            role='alert'
            aria-live='polite'
          >
            {t.kind === 'success' ? '✓ ' : '⚠ '}{t.message}
          </div>
        ))}
      </div>

      <header className='flex flex-col gap-space-xs'>
        <h1 className='text-headline-md font-sans'>Cadastro de beneficiários</h1>
        <p className='text-body-sm text-text-secondary'>
          Payroll Hub — Central simulada de convênios. Ambiente apenas de DEV/MOCK.
        </p>
      </header>

      <div className='flex items-center gap-space-md'>
        <button
          type='button'
          onClick={() => {
            setEditing(null)
            setModalOpen(true)
          }}
          className='bg-primary text-on-primary px-space-md py-space-xs rounded text-label-mono uppercase tracking-[0.06em] hover:bg-primary-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary disabled:opacity-50 disabled:cursor-not-allowed'
          disabled={submitting}
        >
          + Novo beneficiário
        </button>
        <button
          type='button'
          onClick={confirmReset}
          className='border border-border-subtle bg-transparent px-space-md py-space-xs rounded text-text-primary hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          disabled={submitting || loading}
        >
          Resetar fixtures
        </button>
      </div>

      {saveError && (
        <p className='text-sm text-error' role='alert'>
          {saveError}
        </p>
      )}

      <div className='grid grid-cols-2 md:grid-cols-4 gap-space-md'>
        <div className='col-span-2 md:col-span-3'>
          <label
            className='block mb-space-xs text-label-mono uppercase tracking-[0.06em] text-text-secondary'
          >
            Buscar
          </label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder='ID, nome ou CPF'
            className='block w-full rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-text-primary placeholder:text-text-muted focus:border-primary transition-colors'
          />
        </div>
        <div>
          <label
            className='block mb-space-xs text-label-mono uppercase tracking-[0.06em] text-text-secondary'
          >
            Convênio
          </label>
          <select
            value={convenioFilter}
            onChange={(e) => setConvenioFilter(e.target.value)}
            className='block w-full rounded border border-border-subtle bg-surface-base px-space-sm py-space-xs text-text-primary focus:border-primary transition-colors'
          >
            <option value='all'>Todos</option>
            {convenios.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className='col-span-2 md:col-span-1 flex items-end justify-end'>
          <span className='font-mono text-text-secondary'>
            {filtered.length} beneficiário{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      <div className='mt-space-md'>
        {loading ? (
          <p className='text-text-muted'>Carregando…</p>
        ) : filtered.length === 0 ? (
          <div className='bg-surface-raised border border-border-subtle rounded p-space-lg'>
            <p className='text-text-secondary'>Nenhum beneficiário encontrado.</p>
            <p className='text-text-muted text-body-sm mt-space-xs'>
              Use o campo de busca ou o filtro de convênio, ou cadastre um novo
              beneficiário.
            </p>
          </div>
        ) : (
          <div className='overflow-auto border border-border-subtle rounded'>
            <table className='w-full text-left border-collapse'>
              <thead>
                <tr className='border-b border-border-subtle'>
                  <th className='p-space-sm text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                    ID
                  </th>
                  <th className='p-space-sm text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                    Nome
                  </th>
                  <th className='p-space-sm text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                    CPF
                  </th>
                  <th className='p-space-sm text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                    Convênios
                  </th>
                  <th className='p-space-sm text-label-mono uppercase tracking-[0.06em] text-text-muted text-right'>
                    Parcelas
                  </th>
                  <th className='p-space-sm text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id} className='border-b border-border-subtle hover:bg-surface-container transition-colors'>
                    <td className='p-space-sm font-mono text-text-primary'>{b.id}</td>
                    <td className='p-space-sm text-text-primary'>{b.name}</td>
                    <td className='p-space-sm font-mono text-text-secondary'>{b.cpf || '—'}</td>
                    <td className='p-space-sm text-text-secondary'>{convenioTags(b.convenioIds)}</td>
                    <td className='p-space-sm font-mono text-text-secondary text-right'>
                      {b.installmentCount}
                    </td>
                    <td className='p-space-sm'>
                      <button
                        type='button'
                        onClick={() => {
                          setEditing(b)
                          setModalOpen(true)
                        }}
                        className='underline underline-offset-4 hover:text-primary text-text-secondary text-xs font-mono focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                      >
                        Editar
                      </button>{' '}
                      <button
                        type='button'
                        onClick={() => confirmDelete(b.id)}
                        className='underline underline-offset-4 hover:text-error text-text-secondary text-xs font-mono focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BeneficiarioForm
        open={modalOpen}
        convenios={convenios}
        beneficiario={editing}
        onSave={handleSave}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        submitting={submitting}
      />
      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title ?? ''}
        body={confirm?.body ?? ''}
        confirmLabel={confirm?.kind === 'reset' ? 'Restaurar' : 'Excluir'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}
