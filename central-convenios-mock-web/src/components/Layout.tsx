import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { t } from "../i18n";
import type React from "react";

/**
 * A casca do console.
 *
 * A estrutura é a do projeto Stitch `10693093574356571289`: trilho fixo de
 * 240px com a marca, a navegação de sete destinos e o aviso de ambiente; o
 * conteúdo ocupa o resto com a margem de 24px. O título da página mora em cada
 * tela — o cabeçalho global da versão anterior engolia a hierarquia do design.
 */

const NAV = [
  { to: "/", label: t("nav.dashboard"), icon: "dashboard" },
  { to: "/cadastros/beneficiarios", label: t("nav.beneficiaries"), icon: "group" },
  { to: "/cadastros/convenios", label: t("nav.agreements"), icon: "handshake" },
  { to: "/cadastros/parcelas", label: t("nav.installments"), icon: "payments" },
  { to: "/cadastros/autorizacoes", label: t("nav.authorizations"), icon: "verified_user" },
  { to: "/caos", label: t("nav.chaos"), icon: "bug_report" },
  { to: "/log", label: t("nav.log"), icon: "receipt_long" },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (to: string) =>
    to === "/"
      ? location.pathname === "/"
      : location.pathname === to || location.pathname.startsWith(to + "/");

  return (
    <div className="min-h-screen bg-surface text-on-surface font-sans">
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

      <aside className="fixed left-0 top-0 z-30 flex h-screen w-60 flex-col justify-between border-r border-outline-variant bg-surface-container-low px-space-sm py-space-md">
        <div>
          <div className="mb-space-sm border-b border-outline-variant px-3 pb-space-md">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
              <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface">
                PAYROLL HUB
              </span>
            </div>
            <p className="mt-space-xs font-label-sm text-label-sm text-on-surface-variant">
              {t("app.subtitle")}
            </p>
          </div>

          <nav aria-label="Navegação principal" className="flex flex-col gap-1">
            {NAV.map((item) => {
              const active = isActive(item.to);
              return (
                <a
                  key={item.to}
                  href={`#${item.to}`}
                  aria-current={active ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.to);
                  }}
                  className={
                    active
                      ? "flex items-center gap-3 rounded-lg border-l-2 border-primary bg-surface-container/60 py-2 pl-3 pr-3 font-label-md text-label-md text-primary transition-colors duration-150 hover:bg-surface-container-high"
                      : "flex items-center gap-3 rounded-lg py-2 pl-3.5 pr-3 font-label-md text-label-md text-on-surface-variant transition-colors duration-150 hover:bg-surface-container-high hover:text-on-surface"
                  }
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-tertiary/30 bg-tertiary/10 px-3 py-2.5">
          <div className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="material-symbols-outlined mt-0.5 shrink-0 text-[16px] text-tertiary"
            >
              warning
            </span>
            <p className="font-label-sm text-label-sm leading-relaxed text-tertiary">
              {t("app.devBanner")}
            </p>
          </div>
        </div>
      </aside>

      <main id="main" className="ml-60 min-h-screen bg-surface p-margin">
        <Outlet />
      </main>
    </div>
  );
}
