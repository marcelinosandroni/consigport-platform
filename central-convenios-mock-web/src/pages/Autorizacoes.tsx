import { useEffect, useState } from "react";
import { api, mensagemDoErro, type AutorizacaoPanel } from "../api";
import { t } from "../i18n";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader, PrimaryButton } from "../components/ui";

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
    <div className="flex flex-col gap-space-lg">
      <PageHeader
        title={t("page.authorizationsTitle")}
        subtitle={t("page.authorizationsSubtitle")}
        actions={
          <PrimaryButton onClick={abrirCriar}>
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">plus</span>
            Nova autorização
          </PrimaryButton>
        }
      />

      <div className="flex gap-[var(--spacing-space-sm)]">
        <input
          type="text"
          placeholder={t("registries.filterPlaceholder")}
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary"
        />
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
          <label className="mb-1 block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Beneficiário
          </label>
          <input
            value={item.beneficiarioId}
            onChange={(e) => setItem({ ...item, beneficiarioId: e.target.value })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          />
          <label className="mb-1 mt-space-sm block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Convênio
          </label>
          <input
            value={item.convenioId}
            onChange={(e) => setItem({ ...item, convenioId: e.target.value })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          />
        </div>
        <div className="mt-[var(--spacing-space-lg)] flex justify-end gap-[var(--spacing-space-sm)]">
          <button
            onClick={() => setAberto(false)}
            className="rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-label-md text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            {t("common.cancel")}
          </button>
          <button
            onClick={criar}
            className="rounded-lg bg-primary px-space-md py-2 font-label-md text-label-md text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {t("common.save")}
          </button>
        </div>
      </Modal>
    </div>
  );
}
