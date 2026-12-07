import { useEffect } from "react";

import type React from "react";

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
    <>
      <div
        className="fixed inset-0 z-40"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-[var(--spacing-space-md)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative w-full max-w-lg rounded-[var(--radius-lg)] border border-[var(--color-border-prominent)] bg-[var(--color-surface-overlay)] p-[var(--spacing-space-lg)]">
          <h2 id="modal-title" className="font-mono text-[var(--text-headline-sm)] mb-[var(--spacing-space-lg)]">
            {title}
          </h2>
          {children}
        </div>
      </div>
    </>
  );
}
