import { useCallback, useState } from "react";
import { api, type EntradaDeLog } from "../api";
import { t } from "../i18n";
import { DataTable } from "../components/DataTable";
import { useLive } from "../hooks/useLive";
import { HeaderPill, PageHeader } from "../components/ui";

export function Log() {
  const [filtros, setFiltros] = useState<{
    method: string;
    statusClass: string;
    path: string;
    origin: string;
  }>({ method: "", statusClass: "", path: "", origin: "" });
  const [pausado, setPausado] = useState(false);

  const [dados, recarregar] = useLive<EntradaDeLog[]>(
    "log",
    useCallback(() => api.logs(filtros), [filtros]),
    5000,
    pausado,
  );

  const colunas = [
    {
      key: "timestamp",
      label: t("log.timestamp"),
      cell: (l: EntradaDeLog) => (
        <span className="font-mono mono">
          {new Date(l.timestamp).toLocaleString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </span>
      ),
    },
    { key: "method", label: t("log.method"), cell: (l: EntradaDeLog) => (
      <span className={`method-pill ${l.method === "GET" ? "method-get" : l.method === "POST" ? "method-post" : "method-other"}`}>
        {l.method}
      </span>
    ) },
    {
      key: "path",
      label: t("log.path"),
      cell: (l: EntradaDeLog) => <span className="font-mono mono">{l.path}</span>,
    },
    {
      key: "status",
      label: t("log.status"),
      cell: (l: EntradaDeLog) => {
        const cls =
          l.status >= 500
            ? "text-error"
            : l.status >= 400
              ? "text-tertiary"
              : "text-primary";
        return (
          <span className={`font-mono mono font-bold ${cls}`}>{l.status}</span>
        );
      },
    },
    { key: "latency", label: t("log.latencyMs"), cell: (l: EntradaDeLog) => <span className="mono">{l.latencyMs}</span> },
    {
      key: "origin",
      label: t("log.origin"),
      cell: (l: EntradaDeLog) =>
        l.origin === "panel" ? t("log.originPanel") : t("log.originBackend"),
    },
    { key: "actions", label: "", cell: () => <></> },
  ];

  return (
    <div className="flex flex-col gap-space-lg">
      <PageHeader
        title={t("page.logTitle")}
        subtitle={t("page.logSubtitle")}
        actions={
          <HeaderPill tone="primary" dot pulse>
            {pausado ? t("log.paused") : "AO VIVO"}
          </HeaderPill>
        }
      />

      <div className="rounded-xl border border-outline-variant bg-surface-container p-space-md">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-[var(--spacing-space-sm)] mb-[var(--spacing-space-sm)]">
          <input
            type="text"
            placeholder="Método (GET, POST…)"
            value={filtros.method}
            onChange={(e) => setFiltros({ ...filtros, method: e.target.value })}
            className="rounded-lg border border-outline-variant bg-surface-container px-space-sm py-2 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary"
          />
          <select
            value={filtros.statusClass}
            onChange={(e) => setFiltros({ ...filtros, statusClass: e.target.value })}
            className="rounded-lg border border-outline-variant bg-surface-container px-space-sm py-2 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary"
          >
            <option value="">{t("log.method")}</option>
            <option value="2xx">2xx</option>
            <option value="4xx">4xx</option>
            <option value="5xx">5xx</option>
          </select>
          <input
            type="text"
            placeholder="Caminho"
            value={filtros.path}
            onChange={(e) => setFiltros({ ...filtros, path: e.target.value })}
            className="rounded-lg border border-outline-variant bg-surface-container px-space-sm py-2 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary"
          />
          <select
            value={filtros.origin}
            onChange={(e) => setFiltros({ ...filtros, origin: e.target.value })}
            className="rounded-lg border border-outline-variant bg-surface-container px-space-sm py-2 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary"
          >
            <option value="">{t("log.origin")}</option>
            <option value="backend">{t("log.originBackend")}</option>
            <option value="panel">{t("log.originPanel")}</option>
          </select>
        </div>
        <div className="flex items-center gap-[var(--spacing-space-sm)]">
          <button
            onClick={() => setPausado(!pausado)}
            className="rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-label-md text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            {pausado ? t("log.resume") : t("log.pause")}
          </button>
          <button
            onClick={() => {
              setFiltros({ method: "", statusClass: "", path: "", origin: "" });
              recarregar();
            }}
            className="ml-[var(--spacing-space-xs)] px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] text-[var(--color-text-secondary)] font-mono text-[var(--text-body-sm)]"
          >
            Limpar filtros
          </button>
        </div>
        {pausado && (
          <div className="mt-[var(--spacing-space-xs)] text-[var(--text-body-sm)] text-[var(--color-primary)] font-medium">
            {t("log.paused")}
          </div>
        )}
      </div>

      <DataTable<EntradaDeLog>
        columns={colunas}
        rows={(dados ?? []).slice(0, 100)}
        rowActions={() => <></>}
      />
      {(dados ?? []).length === 0 && (
        <div className="text-[var(--color-text-muted)] text-[var(--text-body-sm)]">
          {t("log.noEntries")}
        </div>
      )}
    </div>
  );
}
