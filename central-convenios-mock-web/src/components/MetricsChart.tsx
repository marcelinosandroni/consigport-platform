import { useMemo } from "react";
import { t } from "../i18n";

/**
 * Gráfico de barras: requisições por minuto dos últimos 15 minutos.
 * Números em monoespaço (DESIGN §2).
 */
export function MetricsChart({ buckets }: { buckets: { minuto: string; count: number }[] }) {
  const max = useMemo(
    () => Math.max(1, ...buckets.map((b) => b.count)),
    [buckets],
  );

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
      <div className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)]">
        {t("dashboard.requestsPerMinute")}
      </div>
      <div className="relative h-[140px] w-full">
        <svg className="absolute inset-0 w-full h-full text-[var(--color-text-muted)]" role="img" aria-label="Requisições por minuto nos últimos 15 minutos">
          {buckets.map((bucket, i) => {
            const height = Math.max(6, (bucket.count / max) * 100);
            return (
              <g key={bucket.minuto}>
                <rect
                  x={i * 42}
                  y={120 - height}
                  width={30}
                  height={height}
                  fill="var(--color-text-secondary)"
                  opacity={0.5}
                />
                <text
                  x={i * 42 + 15}
                  y={135}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                  fill="var(--color-text-secondary)"
                >
                  {bucket.minuto.slice(11, 16)}
                </text>
                <text
                  x={i * 42 + 15}
                  y={118 - height}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fill="var(--color-text-primary)"
                  className="mono"
                >
                  {bucket.count}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-[var(--spacing-space-xs)] flex gap-[var(--spacing-space-md)] text-[var(--text-body-sm)]">
        {buckets.map((bucket) => (
          <span key={bucket.minuto} className="flex items-center gap-[var(--spacing-space-xs)]">
            <span className="w-[10px] h-[10px] rounded-full bg-[var(--color-text-secondary)] opacity-50" />
            <span className="font-mono">{bucket.count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
