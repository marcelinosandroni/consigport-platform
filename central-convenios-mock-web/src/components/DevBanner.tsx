import { t } from "../i18n";

/**
 * Banner persistente e não dispensável (FR-14): avisa que o console afeta
 * apenas o ambiente DEV/MOCK.
 */
export function DevBanner() {
  return (
    <div className="flex w-full items-center gap-[var(--spacing-space-sm)] px-[var(--spacing-space-md)] py-[var(--spacing-space-xs)] border-b border-[var(--color-error)] bg-[var(--color-error-container)/30] text-[var(--color-on-error-container)] text-[var(--text-body-sm)] shrink-0 flex-shrink-0 z-10">
      <span aria-hidden="true" className="font-mono">
        DEV/MOCK
      </span>
      <span>{t("common.envWarning")}</span>
    </div>
  );
}
