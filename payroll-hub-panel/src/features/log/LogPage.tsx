import { useTranslation } from 'react-i18next'
import { useLogStream } from './useLogStream'
import { timeOf } from './helpers'
import type { RequestLogEntry } from '../../shared/api'

const DEFAULT_METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const

function methodBadge(method: string) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-tertiary/10 border border-tertiary/40 text-tertiary font-mono text-[11px]"
      aria-label={`Método ${method}`}
    >
      {method}
    </span>
  )
}

function statusBadge(status: number) {
  const cls = Math.floor(status / 100)
  const base = "px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold"
  let variant: string
  let label: string
  if (cls === 2) {
    variant = 'bg-secondary/10 border border-secondary/40 text-secondary'
    label = '2xx'
  } else if (cls === 4) {
    variant = 'bg-surface-container-high border border-border-subtle text-text-muted'
    label = '4xx'
  } else if (cls === 5) {
    variant = 'bg-error/10 border border-error/40 text-error'
    label = '5xx'
  } else {
    variant = 'bg-surface-container-high border border-border-subtle text-text-muted'
    label = String(cls)
  }
  return <span className={`${base} ${variant}`}>{label}</span>
}

export function LogPage() {
  const { t } = useTranslation('common')
  const { entries, filters, setFilters, paused, connected, pause, resume } = useLogStream({
    method: '',
    statusClass: '',
    path: '',
    origem: '',
  })

  return (
    <div className="px-4 py-4 sm:px-6 lg:px-8 space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
        <div className="space-y-1">
          <span className="font-mono text-[11px] font-semibold text-primary uppercase tracking-wider">
            Payroll Hub
          </span>
          <h2 className="text-base font-semibold text-on-surface">{t('appShort')}</h2>
          <p className="text-sm text-text-muted">
            Log ao vivo de requisições recebidas pela Central simulada
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={paused ? resume : pause}
            className="inline-flex items-center gap-2 rounded-md border border-border-subtle bg-surface-raised px-3 py-2 text-sm font-mono text-on-surface hover:bg-surface-container hover:border-border-prominent focus-visible:outline-2 focus-visible:outline-outline"
            aria-pressed={paused}
          >
            {paused ? t('resume') : t('pause')}
          </button>
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-container border border-border-subtle text-xs font-mono text-text-secondary"
            aria-label={connected ? t('live') : t('disconnected')}
          >
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                connected ? 'bg-secondary' : 'bg-text-muted'
              }`}
              aria-hidden="true"
            />
            {connected ? t('live') : t('disconnected')}
          </span>
        </div>
      </header>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
        <div className="relative w-full sm:w-[260px]">
          <input
            className="block w-full rounded-md border border-border-subtle bg-surface-base px-3 py-2 text-sm font-mono text-on-surface placeholder:text-text-muted focus:border-outline focus:ring-0 transition-colors"
            value={filters.path}
            onChange={(e) => setFilters({ ...filters, path: e.target.value })}
            placeholder={t('placeholderSearch')}
          />
        </div>
        <select
          value={filters.method}
          onChange={(e) => setFilters({ ...filters, method: e.target.value })}
          className="rounded-md border border-border-subtle bg-surface-base px-3 py-2 text-sm font-mono text-on-surface focus:border-outline focus:ring-0"
        >
          <option value="">{t('filterMethodAll')}</option>
          {DEFAULT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={filters.statusClass}
          onChange={(e) => setFilters({ ...filters, statusClass: e.target.value })}
          className="rounded-md border border-border-subtle bg-surface-base px-3 py-2 text-sm font-mono text-on-surface focus:border-outline focus:ring-0"
        >
          <option value="">{t('filterStatusAll')}</option>
          <option value="2xx">{t('status2xx')}</option>
          <option value="4xx">{t('status4xx')}</option>
          <option value="5xx">{t('status5xx')}</option>
        </select>
      </div>

      <div className="flex-1 border border-border-subtle bg-surface-raised overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container text-[11px] font-mono font-semibold text-text-muted uppercase tracking-wider sticky top-0 z-10">
              <tr>
                <th className="p-3">{t('colTime')}</th>
                <th className="p-3">{t('colMethod')}</th>
                <th className="p-3">{t('colPath')}</th>
                <th className="p-3">{t('colStatus')}</th>
                <th className="p-3">{t('colLatency')}</th>
                <th className="p-3">{t('colOrigin')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-text-muted text-center">
                    {t('empty')}
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <LogRow key={`${entry.timestamp}-${entry.method}-${entry.path}`} entry={entry} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <footer className="border-t border-border-subtle bg-surface-base pt-3 pb-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold text-text-muted uppercase tracking-wider">
          {t('footer')}
        </span>
        <span className="font-mono text-[11px] text-text-secondary">
          {entries.length} {t('displayed')}{paused ? ` · ${t('pausedActive')}` : ''}
        </span>
      </footer>
    </div>
  )
}

interface LogRowProps {
  entry: RequestLogEntry
}

function LogRow({ entry }: LogRowProps) {
  return (
    <tr className="hover:bg-surface-container-high/50 transition-colors">
      <td className="p-3 text-text-secondary font-mono text-sm">{timeOf(entry.timestamp)}</td>
      <td className="p-3">{methodBadge(entry.method)}</td>
      <td className="p-3 text-on-surface font-mono text-sm truncate max-w-[30rem]" title={entry.path}>
        {entry.path}
      </td>
      <td className="p-3">{statusBadge(entry.status)}</td>
      <td className="p-3 text-text-secondary font-mono text-sm">{entry.latencyMs} ms</td>
      <td className="p-3 font-mono text-[11px] text-text-muted">{entry.origem}</td>
    </tr>
  )
}
