import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { t } from "../i18n";
import type React from "react";
import { DevBanner } from "./DevBanner";

const NAV = [
  { to: "/", label: t("nav.dashboard"), icon: "📊" },
  { to: "/caos", label: t("nav.chaos"), icon: "⚡" },
  { to: "/cadastros/beneficiarios", label: t("nav.beneficiaries"), icon: "👤" },
  { to: "/cadastros/convenios", label: t("nav.agreements"), icon: "🏛️" },
  { to: "/cadastros/parcelas", label: t("nav.installments"), icon: "📄" },
  { to: "/cadastros/autorizacoes", label: t("nav.authorizations"), icon: "📝" },
  { to: "/log", label: t("nav.log"), icon: "📋" },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-surface-base)] text-[var(--color-text-primary)]">
      <a
        href="#main"
        className="skip-link"
        onClick={(e: React.MouseEvent) => {
          e.preventDefault();
          navigate("#main");
        }}
      >
        Pular para o conteúdo
      </a>
      <aside className="flex-none w-[220px] flex-shrink-0 border-r border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] z-20">
        <div className="flex items-center gap-[var(--spacing-space-xs)] px-[var(--spacing-space-md)] py-[var(--spacing-space-lg)]">
          <span className="font-mono text-[var(--color-primary)] font-bold text-sm tracking-tight">
            Payroll Hub
          </span>
        </div>
        <nav className="px-[var(--spacing-space-xs)] py-[var(--spacing-space-sm)]" aria-label="Navegação principal">
          {NAV.map((item) => (
            <a
              key={item.to}
              href={item.to}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.to);
              }}
              className={`flex items-center gap-[var(--spacing-space-sm)] px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-md)] text-[var(--text-body-sm)] transition-colors ${
                location.pathname === item.to || location.pathname.startsWith(item.to + "/")
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)] font-medium"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-container-high)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </nav>
      </aside>
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="flex-none shrink-0 px-[var(--spacing-space-md)] py-[var(--spacing-space-sm)] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-base)]/80 backdrop-blur backdrop-filter-[blur(4px)] z-10 flex items-center justify-between">
          <h1 className="text-[var(--text-headline-sm)] font-medium tracking-tight">
            Payroll Hub — console de simulação de falhas
          </h1>
          <div className="flex-none w-[44px] h-[44px] rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] flex items-center justify-center text-[var(--color-text-muted)] text-[var(--text-label-mono)] font-mono" title={t("common.statusUp")}>
            ●
          </div>
        </header>
        <DevBanner />
        <main id="main" className="flex-1 overflow-y-auto p-[var(--spacing-space-md)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
