import type { HTMLAttributes } from 'react'

/**
 * A block of content that has not arrived yet.
 *
 * The skeleton is the honest shape of a pending read: it draws the
 * rectangles the data will fill, in the colours of the Matrix surfaces,
 * and says nothing — a bar that chatters "loading…" every two seconds is
 * noise. The words around it belong to the screen that owns the state.
 */

export type SkeletonProps = HTMLAttributes<HTMLDivElement>

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden='true'
      className={['rounded-sm bg-surface-container-high', className].filter(Boolean).join(' ')}
      {...props}
    />
  )
}

/** The skeleton of a text line: the row the words will occupy. */
export function SkeletonLine({ className }: { readonly className?: string }) {
  return <Skeleton className={['h-4', className].filter(Boolean).join(' ')} />
}

/** The skeleton of a heading: taller, wider, quieter. */
export function SkeletonTitle({ className }: { readonly className?: string }) {
  return <Skeleton className={['h-6 w-1/3', className].filter(Boolean).join(' ')} />
}