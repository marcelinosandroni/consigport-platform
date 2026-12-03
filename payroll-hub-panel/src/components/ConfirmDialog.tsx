/* Confirmação para ações destrutivas (reset de fixtures, exclusão). */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) {
    return null
  }

  return (
    <>
      <div className='fixed inset-0 z-50 flex items-center justify-center' aria-hidden='true'>
        <div className='absolute inset-0 bg-black/60 backdrop-blur-sm' />
      </div>
      <div className='fixed inset-0 z-50 flex items-center justify-center p-gutter'>
        <div
          className='bg-surface-overlay border border-border-prominent rounded-lg p-space-md w-full max-w-md text-text-primary shadow-lg outline-none'
          role='alertdialog'
          aria-modal='true'
          aria-labelledby='confirm-title'
        >
          <h2 id='confirm-title' className='text-headline-md font-sans mb-space-sm'>
            {title}
          </h2>
          <p className='text-body-md text-text-secondary mb-space-lg'>{body}</p>
          <div className='flex flex-row-reverse gap-space-sm'>
            <button
              type='button'
              onClick={onCancel}
              className='border border-border-subtle bg-transparent px-space-md py-space-xs rounded text-text-primary hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors'
            >
              Cancelar
            </button>
            <button
              type='button'
              onClick={onConfirm}
              className='bg-primary text-on-primary px-space-md py-space-xs rounded text-label-mono uppercase tracking-[0.06em] hover:bg-primary-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary'
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
