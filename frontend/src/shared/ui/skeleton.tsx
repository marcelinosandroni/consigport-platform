import type { HTMLAttributes } from 'react'

/**
 * The placeholder of content that has not arrived yet.
 *
 * A skeleton holds the shape of the data — the box the number will occupy,
 * the rows the table will have — so the screen never collapses while the
 * server answers. It is decoration: the state itself ("loading") is
 * announced by the feature that owns the region, never by the shapes.
 */

export type SkeletonProps = HTMLAttributes<HTMLDivElement>

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden='true'
      className={['animate-pulse rounded-sm bg-surface-container', className].filter(Boolean).join(' ')}
      {...props}
    />
  )
}

/** How wide each line of a text placeholder is, so the last one is shorter. */
const lineWidth = (index: number, total: number): string =>
  index === total - 1 && total > 1 ? 'w-2/3' : 'w-full'

export type SkeletonTextProps = HTMLAttributes<HTMLDivElement> & {
  /** How many lines the placeholder draws. */
  lines?: number
}

/**
 * Lines of text that have not arrived: a paragraph holding its place.
 *
 * The last line is shorter than the rest — a block of text never ends
 * flush with its own box, and a placeholder that does is a placeholder
 * nobody believes.
 */
export function SkeletonText({ lines = 3, className, ...props }: SkeletonTextProps) {
  return (
    <div className={['flex flex-col gap-space-sm', className].filter(Boolean).join(' ')} {...props}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={['h-4', lineWidth(index, lines)].join(' ')} />
      ))}
    </div>
  )
}

/**
 * One line of text that has not arrived.
 *
 * A shortcut for the single-line case, used by the islands that poll while
 * the backend wakes: they draw the shape of one row, not a paragraph.
 */
export function SkeletonLine({ className }: { readonly className?: string }) {
  return <Skeleton className={['h-4 w-full', className].filter(Boolean).join(' ')} />
}

/** A heading that has not arrived: the title line of a card. */
export function SkeletonTitle({ className }: { readonly className?: string }) {
  return <Skeleton className={['h-6 w-1/3', className].filter(Boolean).join(' ')} />
}