import { t } from "../i18n";

const STATUS_STYLE: Record<string, string> = {
  UP: "text-[var(--color-secondary)] bg-[var(--color-secondary-container)/20] border border-[var(--color-secondary-container)/40]",
  DEGRADED: "text-[var(--color-primary)] bg-[var(--color-primary-container)/20] border border-[var(--color-primary-container)/40]",
  DOWN: "text-[var(--color-error)] bg-[var(--color-error-container)/20] border border-[var(--color-error-container)/40]",
};

const STATUS_LABEL: Record<string, string> = {
  UP: t("common.statusUp"),
  DEGRADED: t("common.statusDegraded"),
  DOWN: t("common.statusDown"),
};

const DOT_STYLE: Record<string, string> = {
  UP: "bg-[var(--color-secondary)]",
  DEGRADED: "bg-[var(--color-primary)]",
  DOWN: "bg-[var(--color-error)]",
};

export function HealthCard({
  name,
  status,
  detail,
}: {
  name: string;
  status: string;
  detail: string;
}) {
  const cls = STATUS_STYLE[status] ?? STATUS_STYLE.DOWN;
  const label = STATUS_LABEL[status] ?? status;
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
      <div className="flex items-center gap-[var(--spacing-space-sm)]">
        <span className={`w-[10px] h-[10px] rounded-full ${DOT_STYLE[status] ?? "bg-[var(--color-text-muted)]"}`} />
        <span className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)]">
          {name}
        </span>
      </div>
      <div className="mt-[var(--spacing-space-xs)] font-mono text-[var(--text-code-inline)]">
        <span className={`font-bold ${cls}`}>{label}</span>
      </div>
      <div className="mt-[var(--spacing-space-xs)] text-[var(--text-body-sm)] text-[var(--color-text-secondary)] leading-relaxed">
        {detail}
      </div>
    </div>
  );
}
