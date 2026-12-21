import { useEffect, useState } from "react";
import { api, mensagemDoErro, type Beneficiario } from "../api";
import { t } from "../i18n";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader, PrimaryButton } from "../components/ui";

export function Beneficiarios() {
  const [dados, setDados] = useState<Beneficiario[]>([]);
  const [filtro, setFiltro] = useState("");
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState<"criar" | "editar">("criar");
  const [item, setItem] = useState({ id: "", name: "" });
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  useEffect(() => {
    api.registry().then((r) => setDados(r.beneficiaries));
    const tmr = setInterval(() => api.registry().then((r) => setDados(r.beneficiaries)), 5000);
    return () => clearInterval(tmr);
  }, []);

  const exibidos = dados.filter(
    (b) =>
      b.id.toLowerCase().includes(filtro.toLowerCase()) ||
      b.name.toLowerCase().includes(filtro.toLowerCase()),
  );

  const abrirCriar = () => {
    setModo("criar");
    setItem({ id: "", name: "" });
    setErro(null);
    setAberto(true);
  };

  const abrirEditar = (b: Beneficiario) => {
    setModo("editar");
    setItem({ id: b.id, name: b.name });
    setErro(null);
    setAberto(true);
  };

  const salvar = async () => {
    setErro(null);
    try {
      if (modo === "criar") {
        await api.createBeneficiary(item);
        setSucesso(t("registries.created"));
      } else {
        await api.updateBeneficiary(item.id, item.name);
        setSucesso(t("registries.updated"));
      }
      setAberto(false);
      api.registry().then((r) => setDados(r.beneficiaries));
    } catch (e) {
      setErro(mensagemDoErro(e));
    }
  };

  const excluir = async (id: string, name: string) => {
    if (!window.confirm(t("registries.confirmDelete", { 0: name }))) return;
    try {
      await api.deleteBeneficiary(id);
      setSucesso(t("registries.deleted"));
      api.registry().then((r) => setDados(r.beneficiaries));
    } catch (e) {
      setErro(mensagemDoErro(e));
    }
  };

  return (
    <div className="flex flex-col gap-space-lg">
      <PageHeader
        title={t("page.beneficiariesTitle")}
        subtitle={t("page.beneficiariesSubtitle")}
        actions={
          <PrimaryButton onClick={abrirCriar}>
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">plus</span>
            Novo beneficiário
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

      <DataTable<Beneficiario>
        columns={[
          {
            key: "id",
            label: t("registries.id"),
            cell: (b) => <span className="font-mono mono">{b.id}</span>,
          },
          { key: "name", label: t("registries.name"), cell: (b) => b.name },
          {
            key: "actions",
            label: "",
            cell: () => <></>,
          },
        ]}
        rows={exibidos}
        rowActions={(b) => (
          <div className="flex gap-[var(--spacing-space-xs)]">
            <button
              onClick={() => abrirEditar(b)}
              className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-mono text-[var(--text-body-sm)]"
            >
              {t("common.edit")}
            </button>
            <button
              onClick={() => excluir(b.id, b.name)}
              className="text-[var(--color-error)] hover:underline font-mono text-[var(--text-body-sm)]"
            >
              {t("common.delete")}
            </button>
          </div>
        )}
      />

      <Modal open={aberto} onClose={() => setAberto(false)} title={modo === "criar" ? "Novo beneficiário" : "Editar beneficiário"}>
        <div className="space-y-[var(--spacing-space-sm)]">
          <label className="mb-1 block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Id
          </label>
          <input
            disabled={modo === "editar"}
            value={item.id}
            onChange={(e) => setItem({ ...item, id: e.target.value })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          />
          <label className="mb-1 mt-space-sm block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Nome
          </label>
          <input
            value={item.name}
            onChange={(e) => setItem({ ...item, name: e.target.value })}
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
            onClick={salvar}
            className="rounded-lg bg-primary px-space-md py-2 font-label-md text-label-md text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {t("common.save")}
          </button>
        </div>
      </Modal>
    </div>
  );
}
