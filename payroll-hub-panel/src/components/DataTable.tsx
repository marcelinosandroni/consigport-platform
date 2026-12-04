import { ReactNode } from "react";
import { t } from "../i18n";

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
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] overflow-hidden">
      <table className="w-full text-left border-collapse text-[var(--text-body-sm)]">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)]"
              >
                {c.label}
              </th>
            ))}
            {rowActions && (
              <th className="font-mono text-[var(--text-label-mono)] uppercase tracking-wider text-[var(--color-text-muted)] border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-container)] px-[var(--spacing-space-sm)] py-[var(--spacing-space-xs)] w-[40px]">
                {t("registries.actions")}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-[var(--color-border-subtle)] last:border-0">
              {columns.map((c) => (
                <td key={c.key} className="font-mono mono p-[var(--spacing-space-xs)] px-[var(--spacing-space-sm)] align-top">
                  {c.cell(r)}
                </td>
              ))}
              {rowActions && (
                <td className="p-[var(--spacing-space-xs)] px-[var(--spacing-space-sm)] align-top">
                  {rowActions(r)}
                </td>
              )}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={columns.length + (rowActions ? 1 : 0)}
                className="text-[var(--color-text-muted)] p-[var(--spacing-space-md)] text-[var(--text-body-sm)]"
              >
                Nenhum registro.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
