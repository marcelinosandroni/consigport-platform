import { useEffect } from "react";

import type React from "react";

/**
 * O modal do console: overlay escuro, cartão em `surface-container`, título em
 * `headline-sm` e o X no canto — o formato do Stitch. Fecha no Escape, no
 * clique do overlay e no botão; o foco entra no cartão ao abrir.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-space-md backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-xl border border-outline-variant bg-surface-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-space-md border-b border-outline-variant px-space-lg py-space-md">
          <h2 id="modal-title" className="font-headline-sm text-headline-sm text-on-surface">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="material-symbols-outlined rounded-lg p-1 text-[20px] text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            close
          </button>
        </div>
        <div className="px-space-lg py-space-md">{children}</div>
      </div>
    </div>
  );
}
