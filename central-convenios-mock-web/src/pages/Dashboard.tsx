import { RequestsChart } from "../components/RequestsChart";
import { api } from "../api";
import { t } from "../i18n";
import { useLive } from "../hooks/useLive";
import type { MetricsResponse, HealthResponse, ChaosState, EntradaDeLog } from "../api";
import { Card, CardTitle, HeaderPill, KpiCard, PageHeader, Pill } from "../components/ui";

const BAIXA_CONFIANCA = 30;

/** O rótulo do cenário, do estado do console de caos. */
const CENARIOS: { chave: keyof ChaosState; label: string }[] = [
  { chave: "agendaForceError", label: t("chaos.agendaForceError") },
  { chave: "statusForceTimeout", label: t("chaos.statusForceTimeout") },
  { chave: "rejectByMargin", label: t("chaos.rejectByMargin") },
  { chave: "sleeping", label: t("chaos.sleeping") },
];

const TONE_STATUS: Record<string, "primary" | "tertiary" | "error"> = {
  UP: "primary",
  DEGRADED: "tertiary",
  DOWN: "error",
};

const LABEL_STATUS: Record<string, string> = {
  UP: t("common.statusUp"),
  DEGRADED: t("common.statusDegraded"),
  DOWN: t("common.statusDown"),
};

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function Dashboard() {
  const [metrics] = useLive<MetricsResponse>("metrics", api.metrics);
  const [health] = useLive<HealthResponse>("health", api.health);
  const [chaos] = useLive<ChaosState>("chaos", api.chaos);
  const [logs] = useLive<EntradaDeLog[]>("log", () => api.logs());

  const janela = metrics?.windowMinutes ?? 15;
  const p50 = metrics?.latencyMs.p50 ?? 0;
  const p95 = metrics?.latencyMs.p95 ?? 0;
  const amostras = metrics?.latencyMs.samples ?? 0;
  const total = metrics?.totals.requests ?? 0;
  const erros = metrics?.totals.errors ?? 0;

  const ativos = CENARIOS.filter((c) => chaos?.[c.chave] === true);
  const checks = health?.checks ?? [];
  const up = checks.filter((c) => c.status === "UP").length;

  return (
    <div className="flex flex-col gap-space-lg">
      <PageHeader
        title={t("page.dashboardTitle")}
        subtitle={t("page.dashboardSubtitle")}
        actions={
          <>
            <HeaderPill tone="primary" dot>
              TELEMETRIA ATIVA
            </HeaderPill>
            <HeaderPill tone="neutral" icon="schedule">
              janela {janela} min
            </HeaderPill>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={t("dashboard.requestsTotal")}
          icon="swap_vert"
          value={total.toLocaleString("pt-BR")}
          trend={erros > 0 ? t("dashboard.errorsBadge").replace("{0}", String(erros)) : t("dashboard.noErrors")}
          trendTone={erros > 0 ? "tertiary" : "primary"}
          foot={t("dashboard.windowFoot").replace("{0}", String(janela))}
        />
        <KpiCard
          label={t("dashboard.p50")}
          icon="speed"
          value={`${p50} ms`}
          trend={`${amostras} ${t("dashboard.samples")}`}
          trendTone={amostras < BAIXA_CONFIANCA ? "tertiary" : "primary"}
          foot={amostras < BAIXA_CONFIANCA ? t("dashboard.lowConfidence") : t("dashboard.confidentFoot")}
        />
        <KpiCard
          label={t("dashboard.p95")}
          icon="monitoring"
          value={`${p95} ms`}
          trend={`${janela} min`}
          trendTone="primary"
          foot={t("dashboard.p95Foot")}
        />
        <KpiCard
          label={t("dashboard.activePolls")}
          icon="sync"
          value={String(metrics?.activePolls ?? 0)}
          trend={t("dashboard.stableActive")}
          trendTone="primary"
          foot={t("dashboard.activePollsDesc")}
        />
      </div>

      <div className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardTitle
            aside={<Pill tone="secondary">{t("dashboard.requestsPerMinute")}</Pill>}
          >
            {t("dashboard.chartTitle")}
          </CardTitle>
          <RequestsChart
            buckets={metrics?.requestsPerMinute ?? []}
            label={t("dashboard.chartAria")}
            legend={`${t("dashboard.requestsPerMinute")} · ${total.toLocaleString("pt-BR")} ${t("dashboard.requestsShort")}`}
          />
        </Card>

        <div className="flex flex-col gap-gutter lg:col-span-4">
          <Card>
            <CardTitle aside={<Pill tone={up === checks.length ? "primary" : "tertiary"}>{`${up}/${checks.length || 0}`}</Pill>}>
              {t("dashboard.health")}
            </CardTitle>
            <div className="flex flex-col divide-y divide-outline-variant">
              {checks.map((check) => (
                <div key={check.name} className="flex items-center justify-between py-2.5">
                  <span className="font-body-md text-body-md text-on-surface">{check.name}</span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">{check.detail}</span>
                    <Pill tone={TONE_STATUS[check.status] ?? "error"} dot>
                      {LABEL_STATUS[check.status] ?? check.status}
                    </Pill>
                  </div>
                </div>
              ))}
              {checks.length === 0 ? (
                <p className="py-2.5 font-body-sm text-body-sm text-on-surface-variant">
                  {t("dashboard.noHealth")}
                </p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardTitle
            aside={
              <Pill tone="primary" dot pulse>
                AO VIVO
              </Pill>
            }
          >
            {t("dashboard.eventsStream")}
          </CardTitle>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant">
                  {[t("log.timestamp"), t("log.method"), t("log.path"), t("log.status"), t("log.latencyMs")].map((h, i) => (
                    <th
                      key={h}
                      className={`px-2 py-2 font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant ${i === 0 ? "w-24" : ""} ${i === 4 ? "text-right" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(logs ?? []).slice(0, 8).map((linha) => (
                  <tr
                    key={`${linha.timestamp}-${linha.method}-${linha.path}-${linha.status}`}
                    className="border-b border-outline-variant/60 last:border-0"
                  >
                    <td className="px-2 py-2 font-mono text-label-sm text-on-surface-variant">
                      {hora(linha.timestamp)}
                    </td>
                    <td className="px-2 py-2">
                      <span className={`method-pill ${linha.method === "GET" ? "method-get" : linha.method === "POST" ? "method-post" : "method-other"}`}>
                        {linha.method}
                      </span>
                    </td>
                    <td className="max-w-[280px] truncate px-2 py-2 font-mono text-body-sm text-on-surface">
                      {linha.path}
                    </td>
                    <td className="px-2 py-2 font-mono text-body-sm">
                      <span className={linha.status >= 400 ? "text-error" : "text-primary"}>{linha.status}</span>
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-body-sm text-on-surface-variant">
                      {linha.latencyMs} ms
                    </td>
                  </tr>
                ))}
                {(logs ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-2 py-4 font-body-sm text-body-sm text-on-surface-variant">
                      {t("log.noEntries")}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardTitle
            aside={
              <Pill tone={ativos.length > 0 ? "tertiary" : "primary"}>
                {ativos.length > 0 ? `${ativos.length} ${t("dashboard.active")}` : t("dashboard.none")}
              </Pill>
            }
          >
            {t("dashboard.scenarios")}
          </CardTitle>
          <div className="flex flex-col gap-2">
            {ativos.length > 0 ? (
              ativos.map((c) => (
                <div
                  key={String(c.chave)}
                  className="flex items-start gap-2 rounded-lg border border-tertiary/30 bg-tertiary/10 px-3 py-2"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-tertiary">
                    bug_report
                  </span>
                  <span className="font-label-sm text-label-sm leading-relaxed text-tertiary">{c.label}</span>
                </div>
              ))
            ) : (
              <p className="font-body-sm text-body-sm text-on-surface-variant">{t("dashboard.noScenarios")}</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
