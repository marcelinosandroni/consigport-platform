import { useEffect, useState } from "react";
import { api, mensagemDoErro, type Beneficiario } from "../api";
import { t } from "../i18n";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";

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
    <div className="space-y-[var(--spacing-space-lg)]">
      <div>
        <h2 className="text-[var(--text-headline-md)] font-medium tracking-tight mb-[var(--spacing-space-xs)]">
          Cadastros — Beneficiários
        </h2>
        <p className="text-[var(--text-body-sm)] text-[var(--color-text-secondary)]">
          Cadastro de beneficiários do Payroll Hub (registros em memória do mock).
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
          {t("registries.create")} beneficiário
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
          <label className="block text-[var(--text-label-mono)] font-mono uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)]">
            Id
          </label>
          <input
            disabled={modo === "editar"}
            value={item.id}
            onChange={(e) => setItem({ ...item, id: e.target.value })}
            className="w-full text-[var(--text-body-md)] font-mono rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] p-[var(--spacing-space-xs)]"
          />
          <label className="block text-[var(--text-label-mono)] font-mono uppercase tracking-wider text-[var(--color-text-muted)] mb-[var(--spacing-space-xs)] mt-[var(--spacing-space-xs)]">
            Nome
          </label>
          <input
            value={item.name}
            onChange={(e) => setItem({ ...item, name: e.target.value })}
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
            onClick={salvar}
            className="px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)] font-mono text-[var(--text-body-sm)]"
          >
            {t("common.save")}
          </button>
        </div>
      </Modal>
    </div>
  );
}
