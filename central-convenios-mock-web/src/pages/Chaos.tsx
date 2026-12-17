import { useCallback, useEffect, useState } from "react";
import { api, mensagemDoErro, type ChaosState, type MetricsResponse } from "../api";
import { t } from "../i18n";
import { useLive } from "../hooks/useLive";
import { Card, CardTitle, GhostButton, HeaderPill, PageHeader, Pill } from "../components/ui";

/**
 * Simulação de falhas.
 *
 * Um cartão por falha — selo do que a Central responde, switch à direita — e o
 * painel de impacto ao lado, com o endpoint afetado. É o desenho do Stitch: o
 * operador liga a falha e vê o efeito no log, sem decorar cabeçalho `X-Mock-*`.
 */

type Cenario = {
  readonly key: keyof ChaosState;
  readonly label: string;
  readonly desc: string;
  readonly badge: string;
  readonly endpoint: string;
  readonly icon: string;
};

const CENARIOS: readonly Cenario[] = [
  {
    key: "agendaForceError",
    label: t("chaos.agendaForceError"),
    desc: t("chaos.agendaForceErrorDesc"),
    badge: "HTTP 500",
    endpoint: "GET /beneficiarios/{id}/agenda",
    icon: "error",
  },
  {
    key: "statusForceTimeout",
    label: t("chaos.statusForceTimeout"),
    desc: t("chaos.statusForceTimeoutDesc"),
    badge: "TIMEOUT",
    endpoint: "GET /operacoes-portabilidade/{protocolo}",
    icon: "timer",
  },
  {
    key: "rejectByMargin",
    label: t("chaos.rejectByMargin"),
    desc: t("chaos.rejectByMarginDesc"),
    badge: "HTTP 422",
    endpoint: "POST /operacoes-portabilidade",
    icon: "block",
  },
  {
    key: "sleeping",
    label: t("chaos.sleeping"),
    desc: t("chaos.sleepingDesc"),
    badge: "HTTP 503",
    endpoint: "todos os endpoints de negócio",
    icon: "bedtime",
  },
];

export function Chaos() {
  const [estado, setEstado] = useState<ChaosState>({
    agendaForceError: false,
    statusForceTimeout: false,
    rejectByMargin: false,
    sleeping: false,
    confirmationDelaySeconds: 2,
  });
  const [since, setSince] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [delayInput, setDelayInput] = useState("");
  const [metrics] = useLive<MetricsResponse>("metrics", api.metrics);

  const atualizaDesde = (aplicado: ChaosState) => {
    setSince((s) => {
      const novo: Record<string, number> = { ...s };
      for (const chave of Object.keys(aplicado)) {
        const valor = aplicado[chave as keyof ChaosState];
        if (chave === "confirmationDelaySeconds") continue;
        if (valor === true && !s[chave]) novo[chave] = Date.now();
        if (valor === false) delete novo[chave];
      }
      return novo;
    });
  };

  useEffect(() => {
    api.chaos().then((aplicado) => {
      setEstado(aplicado);
      setDelayInput(String(aplicado.confirmationDelaySeconds));
      atualizaDesde(aplicado);
    });
    const timer = setInterval(() => {
      api.chaos().then((aplicado) => {
        setEstado(aplicado);
        atualizaDesde(aplicado);
      });
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const aplicar = useCallback((proximo: ChaosState) => {
    setError(null);
    if (proximo.confirmationDelaySeconds < 2 || proximo.confirmationDelaySeconds > 10) {
      setError(t("chaos.delayInvalid"));
      return;
    }
    api
      .applyChaos(proximo)
      .then((aplicado) => {
        setEstado(aplicado);
        setDelayInput(String(aplicado.confirmationDelaySeconds));
        atualizaDesde(aplicado);
      })
      .catch((e) => {
        setError(mensagemDoErro(e));
      });
  }, []);

  const alternar = (chave: keyof ChaosState) => {
    aplicar({ ...estado, [chave]: !estado[chave] });
  };

  const alterarDelay = (valor: number) => {
    aplicar({ ...estado, confirmationDelaySeconds: valor });
  };

  const limparTudo = () => {
    api.clearChaos().then((aplicado) => {
      setEstado(aplicado);
      setDelayInput(String(aplicado.confirmationDelaySeconds));
      setSince({});
    });
  };

  const ativos = CENARIOS.filter(({ key }) => estado[key] === true);

  return (
    <div className="flex flex-col gap-space-lg">
      <PageHeader
        title={t("page.chaosTitle")}
        subtitle={t("page.chaosSubtitle")}
        actions={
          <>
            <HeaderPill
              tone={ativos.length > 0 ? "tertiary" : "primary"}
              dot
              pulse={ativos.length > 0}
            >
              {ativos.length === 0
                ? t("chaos.noScenariosHeader")
                : `${ativos.length} ${t("chaos.activeCount")}`}
            </HeaderPill>
            <GhostButton onClick={limparTudo} disabled={ativos.length === 0}>
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                restart_alt
              </span>
              {t("chaos.clearAllButton")}
            </GhostButton>
          </>
        }
      />

      {/* O processamento padrão não é instantâneo nem fixo: a Central leva de 4 a
          60 segundos e reprocessa quando falha. Sem isso, a espera parece travamento. */}
      <p className="font-label-sm text-label-sm text-tertiary">{t("chaos.processingNote")}</p>

      {error ? (
        <p className="rounded-lg border border-error/30 bg-error/10 px-space-md py-2 font-body-sm text-body-sm text-error">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
        <div className="flex flex-col gap-space-sm lg:col-span-8">
          {CENARIOS.map((cenario) => {
            const ativo = estado[cenario.key] === true;
            return (
              <div
                key={String(cenario.key)}
                className={`flex items-center justify-between gap-space-md rounded-xl border bg-surface-container p-space-md transition-colors ${
                  ativo ? "border-tertiary/40" : "border-outline-variant"
                }`}
              >
                <div className="flex min-w-0 gap-space-sm">
                  <span
                    aria-hidden="true"
                    className={`material-symbols-outlined mt-0.5 text-[20px] ${ativo ? "text-tertiary" : "text-on-surface-variant"}`}
                  >
                    {cenario.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-title-md text-title-md text-on-surface">{cenario.label}</h2>
                      <Pill tone={ativo ? "tertiary" : "neutral"}>{cenario.badge}</Pill>
                      {ativo ? (
                        <Pill tone="primary" dot>
                          {t("chaos.activeSinceLabel")} {elapsed(since[String(cenario.key)] ?? 0)}s
                        </Pill>
                      ) : null}
                    </div>
                    <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                      {cenario.desc}
                    </p>
                    <p className="mt-1 font-mono text-label-sm text-text-muted">{cenario.endpoint}</p>
                  </div>
                </div>

                <label className="flex shrink-0 items-center gap-2">
                  <span className="sr-only">{cenario.label}</span>
                  <input
                    type="checkbox"
                    className="switch"
                    checked={ativo}
                    onChange={() => alternar(cenario.key)}
                  />
                </label>
              </div>
            );
          })}

          {/* Atraso de confirmação: um número, não um cenário — por isso o slider. */}
          <div className="rounded-xl border border-outline-variant bg-surface-container p-space-md">
            <div className="flex flex-wrap items-center justify-between gap-space-sm">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[20px] text-on-surface-variant"
                >
                  schedule
                </span>
                <h2 className="font-title-md text-title-md text-on-surface">
                  {t("chaos.confirmationDelay")}
                </h2>
                <Pill tone="secondary">{estado.confirmationDelaySeconds}s</Pill>
              </div>
              <div className="flex items-center gap-space-sm">
                <input
                  type="range"
                  className="delay-slider w-[160px] shrink-0"
                  min="2"
                  max="10"
                  step="1"
                  value={estado.confirmationDelaySeconds}
                  aria-label={t("chaos.confirmationDelay")}
                  onChange={(e) => alterarDelay(Number(e.target.value))}
                />
                <input
                  type="number"
                  min="2"
                  max="10"
                  aria-label={t("chaos.confirmationDelay")}
                  className="w-[64px] rounded-lg border border-outline-variant bg-surface-container px-space-sm py-1 text-right font-mono text-body-sm text-on-surface focus:border-primary"
                  value={delayInput === "" ? estado.confirmationDelaySeconds : delayInput}
                  onChange={(e) => setDelayInput(e.target.value)}
                  onBlur={() => {
                    const v = Number(delayInput);
                    if (Number.isInteger(v) && v >= 2 && v <= 10) alterarDelay(v);
                    setDelayInput(String(estado.confirmationDelaySeconds));
                  }}
                />
              </div>
            </div>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
              {t("chaos.confirmationDelayDesc")}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-gutter lg:col-span-4">
          <Card>
            <CardTitle
              aside={<Pill tone={ativos.length > 0 ? "tertiary" : "primary"}>{ativos.length}</Pill>}
            >
              {t("chaos.impact")}
            </CardTitle>
            {ativos.length === 0 ? (
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {t("chaos.impactNone")}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-outline-variant">
                {ativos.map((c) => (
                  <div key={String(c.key)} className="flex flex-col gap-1 py-2">
                    <span className="font-body-sm text-body-sm text-on-surface">{c.label}</span>
                    <span className="font-mono text-label-sm text-on-surface-variant">
                      {c.endpoint}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-space-sm flex items-center justify-between border-t border-outline-variant pt-space-sm">
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {t("chaos.inFlight")}
              </span>
              <span className="font-mono text-body-sm text-on-surface">
                {metrics?.activePolls ?? 0}
              </span>
            </div>
            {ativos.length > 0 ? (
              <p className="font-label-sm text-label-sm text-on-surface-variant">
                {t("chaos.noExpiry")}
              </p>
            ) : null}
          </Card>

          <div className="rounded-xl border border-tertiary/30 bg-tertiary/10 p-space-md">
            <div className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[18px] text-tertiary"
              >
                shield
              </span>
              <div>
                <p className="font-label-md text-label-md text-tertiary">{t("chaos.prodTitle")}</p>
                <p className="mt-1 font-body-sm text-body-sm text-tertiary/90">
                  {t("chaos.prodBody")}
                </p>
              </div>
            </div>
          </div>

          <a
            href="#/log"
            aria-disabled={ativos.length === 0}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-space-md py-2 font-label-md text-label-md transition-colors ${
              ativos.length === 0
                ? "pointer-events-none border border-outline-variant bg-surface-container text-on-surface-variant opacity-60"
                : "bg-primary text-on-primary hover:bg-primary/90"
            }`}
          >
            {t("chaos.seeLog")}
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
              arrow_forward
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}

function elapsed(inicio: number): string {
  if (!inicio) return "0";
  return Math.max(0, Math.floor((Date.now() - inicio) / 1000)).toString();
}
