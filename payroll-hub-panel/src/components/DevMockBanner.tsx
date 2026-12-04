import { t } from '../i18n.ts'

/**
 * Banner persistente e não descartável: o painel afeta apenas o DEV/MOCK.
 */
export default function DevMockBanner() {
  return (
    <div
      role="banner"
      aria-label={t('envLabel')}
      className={
        'sticky top-0 z-50 flex flex-col items-center gap-space-xs ' +
        'px-space-lg py-space-sm ' +
        'bg-[var(--color-error-container)]/10 ' +
        'border-b border-[var(--color-error)]/50 ' +
        'text-[var(--color-on-error-container)] font-mono text-body-sm'
      }
    >
      <span className="text-label-mono uppercase tracking-wider">
        {t('envLabel')}
      </span>
      <span>{t('envText')}</span>
    </div>
  )
}
