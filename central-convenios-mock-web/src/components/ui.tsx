import type React from "react";

/**
 * Peças do design do Payroll Hub.
 *
 * Cada uma reproduz um bloco do projeto Stitch `10693093574356571289`: o
 * cabeçalho de página com título, subtítulo e pílulas à direita; o cartão de
 * superfície `surface-container` com borda `outline-variant` e raio `xl`; a
 * pílula de estado; e o cartão de KPI com valor grande e selo de tendência.
 */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  readonly title: string;
  readonly subtitle?: string;
  readonly actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-space-md border-b border-outline-variant pb-space-md sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface">{title}</h1>
        {subtitle ? (
          <p className="mt-space-xs font-body-md text-body-md text-on-surface-variant">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-space-sm">{actions}</div> : null}
    </header>
  );
}

export function Card({
  className = "",
  children,
}: {
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <div
      className={`flex flex-col gap-space-sm rounded-xl border border-outline-variant bg-surface-container p-space-md ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  aside,
}: {
  readonly children: React.ReactNode;
  readonly aside?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-outline-variant pb-space-xs">
      <h2 className="font-title-md text-title-md text-on-surface">{children}</h2>
      {aside}
    </div>
  );
}

type Tone = "primary" | "secondary" | "tertiary" | "error" | "neutral";

const TONE: Record<Tone, string> = {
  primary: "text-primary bg-primary/10 border-primary/20",
  secondary: "text-secondary bg-[color-mix(in_srgb,var(--color-secondary)_10%,transparent)] border-[color-mix(in_srgb,var(--color-secondary)_25%,transparent)]",
  tertiary: "text-tertiary bg-tertiary/10 border-tertiary/30",
  error: "text-error bg-error/10 border-error/30",
  neutral: "text-on-surface-variant bg-surface-container-high border-outline-variant",
};

export function Pill({
  tone = "neutral",
  dot = false,
  children,
  pulse = false,
}: {
  readonly tone?: Tone;
  readonly dot?: boolean;
  readonly children: React.ReactNode;
  readonly pulse?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-label-sm text-label-sm ${TONE[tone]}`}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full bg-current ${pulse ? "animate-pulse" : ""}`}
        />
      ) : null}
      {children}
    </span>
  );
}

/** Selo grande do cabeçalho: pílula de telemetria, janela, etc. */
export function HeaderPill({
  tone = "neutral",
  icon,
  dot = false,
  pulse = false,
  children,
}: {
  readonly tone?: Tone;
  readonly icon?: string;
  readonly dot?: boolean;
  readonly pulse?: boolean;
  readonly children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-label-sm text-label-sm ${TONE[tone]}`}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full bg-current ${pulse ? "animate-pulse" : ""}`}
        />
      ) : null}
      {icon ? (
        <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}

export function KpiCard({
  label,
  icon,
  value,
  trend,
  trendTone = "primary",
  foot,
}: {
  readonly label: string;
  readonly icon: string;
  readonly value: string;
  readonly trend?: string;
  readonly trendTone?: Tone;
  readonly foot?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-space-sm rounded-xl border border-outline-variant bg-surface-container p-space-md">
      <div className="flex items-center justify-between">
        <span className="font-label-sm text-label-sm text-on-surface-variant">{label}</span>
        <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-on-surface-variant">
          {icon}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-headline-lg text-headline-lg font-label-lg text-on-surface">{value}</span>
        {trend ? <Pill tone={trendTone}>{trend}</Pill> : null}
      </div>
      {foot ? <div className="font-label-sm text-label-sm text-on-surface-variant">{foot}</div> : null}
    </div>
  );
}

/** Botão primário do design: fundo primário, texto escuro, raio lg. */
export function PrimaryButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 font-label-md text-label-md text-on-primary transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

/** Botão secundário: contorno, sem preenchimento. */
export function GhostButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-3 py-2 font-label-md text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50 ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}
