import { MetricsChart } from "../components/MetricsChart";
import { HealthCard } from "../components/HealthCard";
import { api } from "../api";
import { t } from "../i18n";
import { useLive } from "../hooks/useLive";
import { MetricsResponse, HealthResponse, Evento } from "../api";

const BAIXA_CONFIANCA = 30;

export function Dashboard() {
  const [metrics] = useLive<MetricsResponse>("metrics", api.metrics);
  const [health] = useLive<HealthResponse>("health", api.health);
  const [events] = useLive<Evento[]>("events", api.events);

  return (
    <div className="space-y-[var(--spacing-space-lg)]">
      <div>
        <h2 className="text-[var(--text-headline-md)] font-medium tracking-tight mb-[var(--spacing-space-xs)]">
          {t("dashboard.title")}
        </h2>
        <p className="text-[var(--text-body-sm)] text-[var(--color-text-secondary)]">
          Visão operacional ao vivo do Payroll Hub (simulado). Todos os números vêm de
          <code className="font-mono">GET /_panel/metrics</code>,{" "}
          <code className="font-mono">GET /_panel/health</code> e{" "}
          <code className="font-mono">GET /_panel/events</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-[var(--spacing-space-md)]">
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
          <div className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)]">
            {t("dashboard.requestsPerMinute")}
          </div>
          <MetricsChart
            buckets={(metrics?.requestsPerMinute ?? []).map((b) => ({
              minuto: b.minuto,
              count: b.count,
            }))}
          />
          <div className="mt-[var(--spacing-space-xs)] flex gap-[var(--spacing-space-md)] text-[var(--text-body-sm)]">
            <span className="font-mono mono">
              {metrics?.totals.requests ?? 0}{" "}
              <span className="text-[var(--color-text-muted)]">requisicoes</span>
            </span>
            <span className="font-mono mono">
              {metrics?.totals.errors ?? 0}{" "}
              <span className="text-[var(--color-text-muted)]">erros</span>
            </span>
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
          <div className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)]">
            {t("dashboard.latency")}
          </div>
          <div className="text-[var(--text-metric-stat-mobile)] font-mono mono mb-[var(--spacing-space-xs)]">
            {metrics?.latencyMs.p50 ?? 0} / {metrics?.latencyMs.p95 ?? 0} ms
          </div>
          <span className="font-mono text-[var(--text-body-sm)]">
            {metrics?.latencyMs.samples ?? 0} {t("dashboard.samples")}
            {metrics != null && metrics.latencyMs.samples < BAIXA_CONFIANCA ? (
              <span className="ml-[var(--spacing-space-xs)] text-[var(--color-error)] font-medium">
                {t("dashboard.lowConfidence")}
              </span>
            ) : null}
          </span>
          <div className="mt-[var(--spacing-space-xs)] text-[var(--text-body-sm)] text-[var(--color-text-muted)]">
            p50 / p95 da janela atual
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
          <div className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)]">
            {t("dashboard.activePolls")}
          </div>
          <div className="text-[var(--text-metric-stat-mobile)] font-mono mono">
            {metrics?.activePolls ?? 0}
          </div>
          <div className="mt-[var(--spacing-space-xs)] text-[var(--text-body-sm)] text-[var(--color-text-muted)]">
            {t("dashboard.activePollsDesc")}
          </div>
        </div>

        {(health?.checks ?? []).map((check) => (
          <HealthCard
            key={check.name}
            name={check.name}
            status={check.status}
            detail={check.detail}
          />
        ))}
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
        <div className="flex items-center gap-[var(--spacing-space-sm)] mb-[var(--spacing-space-sm)]">
          <h3 className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)]">
            {t("dashboard.events")}
          </h3>
        </div>
        <div className="max-h-[300px] overflow-y-auto space-y-[var(--spacing-space-xs)] text-[var(--text-body-sm)]">
          {(events ?? []).map((evento) => (
            <div
              key={evento.timestamp + evento.tipo}
              className="flex gap-[var(--spacing-space-sm)] text-[var(--text-code-inline)] mono"
            >
              <span className="text-[var(--color-text-muted)] w-[64px]">
                {new Date(evento.timestamp).toLocaleString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
              <span className="font-mono text-[var(--color-text-secondary)] w-[40px] shrink-0">
                {evento.tipo}
              </span>
              <span className="text-[var(--color-text-secondary)] w-[20px] shrink-0 font-mono text-[var(--text-label-mono)] uppercase tracking-wider">
                {evento.ator === "panel" ? t("dashboard.actorPanel") : evento.ator === "system" ? t("dashboard.actorSystem") : t("dashboard.actorTest")}
              </span>
              <span>{evento.detalhe}</span>
            </div>
          ))}
          {(events ?? []).length === 0 && (
            <div className="text-[var(--color-text-muted)]">{t("dashboard.noEvents")}</div>
          )}
        </div>
      </div>
    </div>
  );
}
