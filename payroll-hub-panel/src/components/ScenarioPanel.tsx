import { useState } from 'react'
import { t } from '../i18n.ts'

interface Scenario {
  key: keyof ChaosState
  label: string
}

type ChaosState = {
  agendaForceError: boolean
  statusForceTimeout: boolean
  rejectByMargin: boolean
  sleeping: boolean
  confirmationDelaySeconds: number
  activeSinceSeconds: number
}

const SCENARIOS: Scenario[] = [
  { key: 'agendaForceError', label: t('scenarioAgendaForceError') },
  { key: 'statusForceTimeout', label: t('scenarioStatusForceTimeout') },
  { key: 'rejectByMargin', label: t('scenarioRejectByMargin') },
  { key: 'sleeping', label: t('scenarioSleeping') },
]

interface ScenarioPanelProps {
  chaos: ChaosState | null
  onClear: () => Promise<void>
}

export default function ScenarioPanel({ chaos, onClear }: ScenarioPanelProps) {
  const [clearing, setClearing] = useState(false)
  const active = chaos
    ? SCENARIOS.filter((s) => chaos[s.key])
    : []

  async function handleClear() {
    setClearing(true)
    try {
      await onClear()
    } finally {
      setClearing(false)
    }
  }

  return (
    <section className="rounded-lg border border-border-subtle bg-surface-raised p-space-md">
      <h2 className="text-label-mono uppercase mb-space-md">
        {t('scenariosTitle')}
      </h2>
      {active.length === 0 ? (
        <p className="text-body-sm text-text-muted">{t('scenariosNone')}</p>
      ) : (
        <div className="flex flex-col gap-space-sm">
          {active.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-between border-b border-border-subtle pb-space-sm last:border-0 pb-0"
            >
              <span className="text-body-sm text-text-primary">{s.label}</span>
              <span className="font-mono text-body-sm text-text-secondary">
                {t('scenariosActiveFor', { s: chaos!.activeSinceSeconds })}
              </span>
            </div>
          ))}
          <button
            onClick={handleClear}
            disabled={clearing}
            aria-label={t('scenariosClearAll')}
            className="mt-space-md inline-flex items-center gap-space-xs rounded border border-border-subtle bg-transparent px-space-md py-space-sm text-body-sm text-text-primary hover:bg-[rgba(255,255,255,0.04)] focus-visible:ring-2 focus-visible:ring-[var(--color-outline)] disabled:opacity-50 disabled:pointer-events-none min-h-[44px] min-w-[44px]"
          >
            {t('scenariosClearAll')}
            {clearing && ' …'}
          </button>
        </div>
      )}
    </section>
  )
}
