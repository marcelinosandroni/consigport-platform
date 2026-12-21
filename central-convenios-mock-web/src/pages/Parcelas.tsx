import { useEffect, useState } from "react";
import { api, mensagemDoErro, type InstallmentSummary } from "../api";
import { t } from "../i18n";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { PageHeader, PrimaryButton } from "../components/ui";

function valorFormatado(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

export function Parcelas() {
  const [dados, setDados] = useState<InstallmentSummary[]>([]);
  const [filtro, setFiltro] = useState("");
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState<"criar" | "editar">("criar");
  const [item, setItem] = useState({
    parcelaId: "",
    beneficiarioId: "",
    convenioId: "",
    valor: "",
    dataDesconto: "",
    status: "ABERTA",
  });
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  useEffect(() => {
    api.registry().then((r) => setDados(r.installments));
    const tmr = setInterval(() => api.registry().then((r) => setDados(r.installments)), 5000);
    return () => clearInterval(tmr);
  }, []);

  const exibidos = dados.filter(
    (p) =>
      p.parcelaId.toLowerCase().includes(filtro.toLowerCase()) ||
      p.beneficiarioId.toLowerCase().includes(filtro.toLowerCase()) ||
      p.convenioId.toLowerCase().includes(filtro.toLowerCase()),
  );

  const abrirCriar = () => {
    setModo("criar");
    setItem({ parcelaId: "", beneficiarioId: "", convenioId: "", valor: "", dataDesconto: "", status: "ABERTA" });
    setErro(null);
    setAberto(true);
  };

  const abrirEditar = (p: InstallmentSummary) => {
    setModo("editar");
    setItem({
      parcelaId: p.parcelaId,
      beneficiarioId: p.beneficiarioId,
      convenioId: p.convenioId,
      valor: String(p.valor),
      dataDesconto: p.dataDesconto,
      status: p.status,
    });
    setErro(null);
    setAberto(true);
  };

  const salvar = async () => {
    setErro(null);
    const valor = Number(item.valor);
    if (!Number.isFinite(valor) || valor < 0) {
      setErro("O valor deve ser um número maior ou igual a zero.");
      return;
    }
    try {
      if (modo === "criar") {
        await api.createInstallment({
          parcelaId: item.parcelaId,
          beneficiarioId: item.beneficiarioId,
          convenioId: item.convenioId,
          valor,
          dataDesconto: item.dataDesconto,
          status: item.status as "ABERTA" | "FECHADA",
        });
        setSucesso(t("registries.created"));
      } else {
        await api.updateInstallment(item.parcelaId, {
          valor,
          dataDesconto: item.dataDesconto,
          status: item.status as "ABERTA" | "FECHADA",
        });
        setSucesso(t("registries.updated"));
      }
      setAberto(false);
      api.registry().then((r) => setDados(r.installments));
    } catch (e) {
      setErro(mensagemDoErro(e));
    }
  };

  const excluir = async (id: string) => {
    if (!window.confirm(t("registries.confirmDelete", { 0: id }))) return;
    try {
      await api.deleteInstallment(id);
      setSucesso(t("registries.deleted"));
      api.registry().then((r) => setDados(r.installments));
    } catch (e) {
      setErro(mensagemDoErro(e));
    }
  };

  const statusBadge = (status: string) => {
    const cls =
      status === "ABERTA"
        ? "text-[var(--color-secondary)] border border-[var(--color-secondary-container)/40]"
        : "text-[var(--color-error)] border border-[var(--color-error-container)/40]";
    return (
      <span className={`font-mono text-[var(--text-label-mono)] px-[var(--spacing-space-xs)] py-[0.05rem] rounded-[var(--radius-sm)] border ${cls}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-space-lg">
      <PageHeader
        title={t("page.installmentsTitle")}
        subtitle={t("page.installmentsSubtitle")}
        actions={
          <PrimaryButton onClick={abrirCriar}>
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">plus</span>
            Nova parcela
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

      <DataTable<InstallmentSummary>
        columns={[
          {
            key: "parcelaId",
            label: "Parcela",
            cell: (p) => <span className="font-mono mono">{p.parcelaId}</span>,
          },
          {
            key: "beneficiario",
            label: t("registries.beneficiary"),
            cell: (p) => <span className="font-mono mono">{p.beneficiarioId}</span>,
          },
          {
            key: "convenio",
            label: t("registries.agreement"),
            cell: (p) => <span className="font-mono mono">{p.convenioId}</span>,
          },
          { key: "valor", label: t("registries.value"), cell: (p) => <span className="mono">{valorFormatado(p.valor)}</span> },
          { key: "data", label: t("registries.dueDate"), cell: (p) => <span className="font-mono mono">{p.dataDesconto}</span> },
          { key: "status", label: t("registries.status"), cell: (p) => statusBadge(p.status) },
          { key: "actions", label: "", cell: () => <></> },
        ]}
        rows={exibidos}
        rowActions={(p) => (
          <div className="flex gap-[var(--spacing-space-xs)]">
            <button
              onClick={() => abrirEditar(p)}
              className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] font-mono text-[var(--text-body-sm)]"
            >
              {t("common.edit")}
            </button>
            <button
              onClick={() => excluir(p.parcelaId)}
              className="text-[var(--color-error)] hover:underline font-mono text-[var(--text-body-sm)]"
            >
              {t("common.delete")}
            </button>
          </div>
        )}
      />

      <Modal open={aberto} onClose={() => setAberto(false)} title={modo === "criar" ? "Nova parcela" : "Editar parcela"}>
        <div className="space-y-[var(--spacing-space-sm)]">
          <label className="mb-1 block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Id da parcela
          </label>
          <input
            disabled={modo === "editar"}
            value={item.parcelaId}
            onChange={(e) => setItem({ ...item, parcelaId: e.target.value })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          />
          <label className="mb-1 mt-space-sm block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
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
          <label className="mb-1 mt-space-sm block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Valor
          </label>
          <input
            type="text"
            value={item.valor}
            onChange={(e) => setItem({ ...item, valor: e.target.value })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          />
          <label className="mb-1 mt-space-sm block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Data do desconto
          </label>
          <input
            type="date"
            value={item.dataDesconto}
            onChange={(e) => setItem({ ...item, dataDesconto: e.target.value })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          />
          <label className="mb-1 mt-space-sm block font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant">
            Status
          </label>
          <select
            value={item.status}
            onChange={(e) => setItem({ ...item, status: e.target.value as "ABERTA" | "FECHADA" })}
            className="w-full rounded-lg border border-outline-variant bg-surface-container px-space-md py-2 font-body-md text-body-md text-on-surface focus:border-primary"
          >
            <option value="ABERTA">{t("registries.open")}</option>
            <option value="FECHADA">{t("registries.closed")}</option>
          </select>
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
