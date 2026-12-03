import { t } from '../i18n.ts'

interface LayoutProps {
  children: React.ReactNode
  statusPill?: React.ReactNode
}

export default function Layout({ children, statusPill }: LayoutProps) {
  return (
    <div className="min-h-screen text-text-primary">
      <a
        href="#painel-conteudo"
        className="skip-link"
      >
        {t('skipLink')}
      </a>
      <header
        className="sticky top-0 z-40 flex items-center justify-between gap-space-md px-space-lg py-space-sm border-b border-border-subtle bg-surface-base/80 backdrop-blur-md"
      >
        <div className="flex items-center gap-space-md">
          <span className="font-mono text-label-mono uppercase tracking-wider">
            payroll hub
          </span>
          <span className="text-body-sm text-text-muted">{t('appSubtitle')}</span>
        </div>
        {statusPill}
      </header>
      <main id="painel-conteudo" className="mx-auto p-space-md lg:p-space-lg max-w-[1320px]">
        {children}
      </main>
    </div>
  )
}
