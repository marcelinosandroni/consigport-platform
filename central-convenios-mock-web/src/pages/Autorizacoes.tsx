import { useEffect, useState } from "react";
import { api, mensagemDoErro, type AutorizacaoPanel } from "../api";
import { t } from "../i18n";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";

export function Autorizacoes() {
  const [dados, setDados] = useState<AutorizacaoPanel[]>([]);
  const [filtro, setFiltro] = useState("");
  const [aberto, setAberto] = useState(false);
  const [item, setItem] = useState({ beneficiarioId: "", convenioId: "" });
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  useEffect(() => {
    api.registry().then((r) => setDados(r.authorizations));
    const tmr = setInterval(() => api.registry().then((r) => setDados(r.authorizations)), 5000);
    return () => clearInterval(tmr);
  }, []);

  const exibidos = dados.filter(
    (a) =>
      a.autorizacaoId.toLowerCase().includes(filtro.toLowerCase()) ||
      a.beneficiarioId.toLowerCase().includes(filtro.toLowerCase()) ||
      a.convenioId.toLowerCase().includes(filtro.toLowerCase()),
  );

  const abrirCriar = () => {
    setItem({ beneficiarioId: "", convenioId: "" });
    setErro(null);
    setAberto(true);
  };

  const criar = async () => {
    setErro(null);
    try {
      await api.createAuthorization(item);
      setSucesso(t("registries.created"));
      setAberto(false);
      api.registry().then((r) => setDados(r.authorizations));
    } catch (e) {
      setErro(mensagemDoErro(e));
    }
  };

  const revogar = async (id: string) => {
    if (!window.confirm(t("registries.confirmDelete", { 0: id }))) return;
    try {
      await api.revokeAuthorization(id);
      setSucesso(t("registries.deleted"));
      api.registry().then((r) => setDados(r.authorizations));
    } catch (e) {
      setErro(mensagemDoErro(e));
    }
  };

  return (
    <div className="space-y-[var(--spacing-space-lg)]">
      <div>
        <h2 className="text-[var(--text-headline-md)] font-medium tracking-tight mb-[var(--spacing-space-xs)]">
          Cadastros — Autorizações
        </h2>
        <p className="text-[var(--text-body-sm)] text-[var(--color-text-secondary)]">
          Opt-ins de beneficiários por convênio. Criados pelo mock com assinatura
          interna (caminho DEV-only do painel).
        </p>
      </div>

      <div className="flex gap-[var(--spacing-space-sm)]">
        <input
          type="text"
          placeholder={t("registries.filterPlaceholder")}
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="flex-1 text-[var(--text-body-md)] font-mono rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] p-[var(--spacing-space-xs)]"
        />
        <button
          onClick={abrirCriar}
          className="flex items-center gap-[var(--spacing-space-xs)] px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)] font-mono text-[var(--text-body-sm)]"
        >
          {t("registries.create")} autorização
        </button>
      </div>

      {erro && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--color-error)] bg-[var(--color-error-container)/20] p-[var(--spacing-space-sm)] text-[var(--text-body-sm)] text-[var(--color-error)] font-medium">
          {erro}
        </div>
      )}
      {sucesso && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--color-secondary)] bg-[var(--color-secondary-container)/20] p-[var(--spacing-space-sm)] text-[var(--text-body-sm)] text-[var(--color-secondary)] font-medium">
          {sucesso}
        </div>
      )}

      <DataTable<AutorizacaoPanel>
        columns={[
          {
            key: "autorizacaoId",
            label: "Id",
            cell: (a) => <span className="font-mono mono">{a.autorizacaoId}</span>,
          },
          {
            key: "beneficiario",
            label: t("registries.beneficiary"),
            cell: (a) => <span className="font-mono mono">{a.beneficiarioId}</span>,
          },
          {
            key: "convenio",
            label: t("registries.agreement"),
            cell: (a) => <span className="font-mono mono">{a.convenioId}</span>,
          },
          {
            key: "criadaEm",
            label: t("registries.createdAt"),
            cell: (a) => <span className="font-mono mono">{new Date(a.criadaEm).toLocaleString("pt-BR")}</span>,
          },
          { key: "actions", label: "", cell: () => <></> },
        ]}
        rows={exibidos}
        rowActions={(a) => (
          <button
            onClick={() => revogar(a.autorizacaoId)}
            className="text-[var(--color-error)] hover:underline font-mono text-[var(--text-body-sm)] block"
          >
            {t("common.delete")} (revogar)
          </button>
        )}
      />

      <Modal open={aberto} onClose={() => setAberto(false)} title="Nova autorização">
        <div className="space-y-[var(--spacing-space-sm)]">
          <label className="block text-[var(--text-label-mono)] font-mono uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)]">
            Beneficiário
          </label>
          <input
            value={item.beneficiarioId}
            onChange={(e) => setItem({ ...item, beneficiarioId: e.target.value })}
            className="w-full text-[var(--text-body-md)] font-mono rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] p-[var(--spacing-space-xs)]"
          />
          <label className="block text-[var(--text-label-mono)] font-mono uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)] mt-[var(--spacing-space-xs)]">
            Convênio
          </label>
          <input
            value={item.convenioId}
            onChange={(e) => setItem({ ...item, convenioId: e.target.value })}
            className="w-full text-[var(--text-body-md)] font-mono rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] p-[var(--spacing-space-xs)]"
          />
        </div>
        <div className="mt-[var(--spacing-space-lg)] flex justify-end gap-[var(--spacing-space-sm)]">
          <button
            onClick={() => setAberto(false)}
            className="px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] text-[var(--color-text-secondary)] font-mono text-[var(--text-body-sm)]"
          >
            {t("common.cancel")}
          </button>
          <button
            onClick={criar}
            className="px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)] font-mono text-[var(--text-body-sm)]"
          >
            {t("common.save")}
          </button>
        </div>
      </Modal>
    </div>
  );
}
