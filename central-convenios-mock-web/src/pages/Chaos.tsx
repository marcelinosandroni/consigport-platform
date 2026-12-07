import { useCallback, useEffect, useState } from "react";
import { api, mensagemDoErro, type ChaosState } from "../api";
import { t } from "../i18n";

const TOGGLES: { key: keyof ChaosState; label: string; desc: string }[] = [
  {
    key: "agendaForceError",
    label: t("chaos.agendaForceError"),
    desc: t("chaos.agendaForceErrorDesc"),
  },
  {
    key: "statusForceTimeout",
    label: t("chaos.statusForceTimeout"),
    desc: t("chaos.statusForceTimeoutDesc"),
  },
  {
    key: "rejectByMargin",
    label: t("chaos.rejectByMargin"),
    desc: t("chaos.rejectByMarginDesc"),
  },
  {
    key: "sleeping",
    label: t("chaos.sleeping"),
    desc: t("chaos.sleepingDesc"),
  },
];

export function Chaos() {
  const [estado, setEstado] = useState<ChaosState>({
    agendaForceError: false,
    statusForceTimeout: false,
    rejectByMargin: false,
    confirmationDelaySeconds: 2,
    sleeping: false,
  });
  const [since, setSince] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [delayInput, setDelayInput] = useState("");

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

  const aplicar = useCallback(
    (proximo: ChaosState) => {
      setError(null);
      if (
        proximo.confirmationDelaySeconds < 2 ||
        proximo.confirmationDelaySeconds > 10
      ) {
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
    },
    [],
  );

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

  const ativos = TOGGLES.filter(({ key }) => estado[key as keyof ChaosState]);

  return (
    <div className="space-y-[var(--spacing-space-lg)]">
      <div>
        <h2 className="text-[var(--text-headline-md)] font-medium tracking-tight mb-[var(--spacing-space-xs)]">
          {t("chaos.title")}
        </h2>
        <p className="text-[var(--text-body-sm)] text-[var(--color-text-secondary)] max-w-[42rem]">
          {t("chaos.intro")}
        </p>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
        <div className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-md)]">
          Toggle de falhas
        </div>
        <div className="space-y-[var(--spacing-space-sm)]">
          {TOGGLES.map(({ key, label, desc }) => (
            <div
              key={key}
              className="flex items-center justify-between gap-[var(--spacing-space-sm)]"
            >
              <div className="flex-1">
                <label
                  className="flex items-center gap-[var(--spacing-space-sm)] cursor-pointer text-[var(--text-body-md)] select-none"
                >
                  <input
                    type="checkbox"
                    className="switch shrink-0"
                    checked={Boolean(estado[key])}
                    onChange={() => alternar(key)}
                    readOnly={key === "confirmationDelaySeconds"}
                  />
                  <span className={estado[key] ? "font-medium" : ""}>{label}</span>
                </label>
                <p className="text-[var(--text-body-sm)] text-[var(--color-text-muted)] mt-[var(--spacing-space-xs)]">
                  {desc}
                </p>
              </div>
              {estado[key] && (
                <span className="font-mono text-[var(--text-label-mono)] px-[var(--spacing-space-xs)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-border-prominent)] bg-[var(--color-surface-container-high)]">
                  ativo
                </span>
              )}
            </div>
          ))}
          <div className="flex items-center justify-between gap-[var(--spacing-space-sm)] pt-[var(--spacing-space-xs)]">
            <div className="flex-1">
              <label className="flex items-center gap-[var(--spacing-space-sm)] cursor-pointer text-[var(--text-body-md)] select-none">
                <span>{labelDelay(estado.confirmationDelaySeconds)}</span>
              </label>
              <p className="text-[var(--text-body-sm)] text-[var(--color-text-muted)] mt-[var(--spacing-space-xs)]">
                {t("chaos.confirmationDelayDesc")}
              </p>
            </div>
            <div className="flex items-end gap-[var(--spacing-space-xs)]">
              <input
                type="range"
                className="delay-slider w-[160px] shrink-0"
                min="2"
                max="10"
                step="1"
                value={estado.confirmationDelaySeconds}
                onChange={(e) => alterarDelay(Number(e.target.value))}
              />
              <input
                type="number"
                className="w-[44px] text-[var(--text-body-md)] font-mono rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] p-[var(--spacing-space-xs)] text-right"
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
          {error && (
            <div className="mt-[var(--spacing-space-sm)] text-[var(--text-body-sm)] text-[var(--color-error)] font-medium">
              {error}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-[var(--spacing-space-md)]">
        <div className="flex items-center justify-between mb-[var(--spacing-space-md)]">
          <h3 className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)]">
            {t("chaos.activeScenarios")}
          </h3>
          <button
            onClick={limparTudo}
            disabled={ativos.length === 0}
            className="flex items-center gap-[var(--spacing-space-xs)] px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] text-[var(--text-body-sm)] font-mono disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("common.clearAll")}
          </button>
        </div>
        {ativos.length === 0 ? (
          <div className="text-[var(--text-body-sm)] text-[var(--color-text-muted)]">
            {t("chaos.noneActive")}
          </div>
        ) : (
          <div className="space-y-[var(--spacing-space-xs)]">
            {ativos.map(({ key }) => {
              const iniciado = since[key] ?? 0;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container-high)]"
                >
                  <div className="flex items-center gap-[var(--spacing-space-sm)]">
                    <span className="w-[10px] h-[10px] rounded-full bg-[var(--color-primary)]" />
                    <span className="font-mono text-[var(--text-body-sm)]">{toggleLabel(key)}</span>
                  </div>
                  <span className="font-mono text-[var(--text-body-sm)] mono">
                    {t("common.activeSince")} {elapsed(iniciado)} {t("common.seconds")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function toggleLabel(key: string): string {
  const map: Record<string, string> = {
    agendaForceError: t("chaos.agendaForceError"),
    statusForceTimeout: t("chaos.statusForceTimeout"),
    rejectByMargin: t("chaos.rejectByMargin"),
    sleeping: t("chaos.sleeping"),
  };
  return map[key] ?? key;
}

function labelDelay(segundos: number): string {
  return `${segundos} s`;
}

function elapsed(inicio: number): string {
  return Math.max(0, Math.floor((Date.now() - inicio) / 1000)).toString();
}
