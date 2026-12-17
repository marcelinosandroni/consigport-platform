import { ReactNode } from "react";
import { t } from "../i18n";

/**
 * A tabela do console.
 *
 * Densidade é o ponto: linha de 36px, cabeçalho em `label-sm` sobre
 * `surface-container-high`, réguas de 1px em `outline-variant` e hover na
 * linha inteira. Números e identificadores entram em mono tabular; texto
 * corrido fica na sans, para o olho separar código de conteúdo.
 */
export function DataTable<T>({
  columns,
  rows,
  rowActions,
}: {
  columns: { key: string; label: string; cell: (r: T) => ReactNode }[];
  rows: T[];
  rowActions?: (r: T) => ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="bg-surface-container-high">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className="whitespace-nowrap border-b border-outline-variant px-space-md py-2 font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant"
              >
                {c.label}
              </th>
            ))}
            {rowActions ? (
              <th
                scope="col"
                className="w-[140px] border-b border-outline-variant px-space-md py-2 text-right font-label-sm text-label-sm uppercase tracking-wide text-on-surface-variant"
              >
                {t("registries.actions")}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className="border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-high/60"
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className="px-space-md py-2 align-middle font-mono text-body-sm text-on-surface"
                >
                  {c.cell(r)}
                </td>
              ))}
              {rowActions ? (
                <td className="px-space-md py-2 text-right align-middle">{rowActions(r)}</td>
              ) : null}
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (rowActions ? 1 : 0)}
                className="px-space-md py-6 text-center font-body-sm text-body-sm text-on-surface-variant"
              >
                Nenhum registro.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
