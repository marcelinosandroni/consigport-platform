import type { HTMLAttributes } from 'react'

/**
 * A progress bar, from 0 to 1.
 *
 * The bar carries the rhythm of a wait: it moves with the estimate and is
 * recalibrated by the time that actually passed. Colours come from the
 * Matrix tokens — the track is a surface, the fill is the accent — and the
 * value is announced once through `aria-valuenow`, never narrated in a
 * live region.
 */

export type ProgressProps = HTMLAttributes<HTMLDivElement> & {
  /** The progress of the work, from 0 to 1. Values outside are clamped. */
  readonly value: number
}

export function Progress({ value, className, ...props }: ProgressProps) {
  const bounded = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
  const percent = Math.round(bounded * 100)

  return (
    <div
      role='progressbar'
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={[
        'h-2 w-full overflow-hidden rounded-sm bg-surface-container-high',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <div
        className='h-full rounded-sm bg-primary transition-[width] duration-700 ease-linear'
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}