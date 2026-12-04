import { useState } from 'react'
import { t } from '../i18n.ts'
import { resetFixtures } from '../api.ts'

/**
 * Ação destrutiva com confirmação explícita (FR-16: reset por detrás de
 * confirmação). Resultado sai em uma região role="alert".
 */
export default function ResetButton({
  onReset,
}: {
  onReset: (ok: boolean, message: string) => void
}) {
  const [working, setWorking] = useState(false)

  async function handleClick() {
    if (!window.confirm(t('resetConfirm'))) {
      return
    }
    setWorking(true)
    try {
      await resetFixtures()
      onReset(true, t('resetOk'))
    } catch {
      onReset(false, t('resetError'))
    } finally {
      setWorking(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={working}
      className="inline-flex items-center gap-space-xs rounded border border-border-subtle bg-transparent px-space-md py-space-sm text-body-sm text-text-primary hover:bg-[rgba(255,255,255,0.04)] focus-visible:ring-2 focus-visible:ring-[var(--color-outline)] disabled:opacity-50 disabled:pointer-events-none min-h-[44px]"
    >
      {working ? `${t('resetLabel')} …` : t('resetLabel')}
    </button>
  )
}
