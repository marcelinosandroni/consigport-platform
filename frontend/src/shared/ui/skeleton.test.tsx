import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Skeleton, SkeletonLine, SkeletonTitle } from './skeleton.tsx'

/** A skeleton is the honest shape of a pending read: it draws the
 * rectangles the data will fill and says nothing — the words around it
 * belong to the screen that owns the state. */
describe('Skeleton', () => {
  it('draws the block the data will fill', () => {
    const { container } = render(<Skeleton className='h-16' />)

    const block = container.firstElementChild
    expect(block).not.toBeNull()
    expect(block).toHaveClass('bg-surface-container-high', 'rounded-sm', 'h-16')
  })

  it('says nothing to the reader: the shape is decoration', () => {
    render(<Skeleton />)

    expect(screen.queryByText(/./)).not.toBeInTheDocument()
  })

  it('hides the decoration from the screen reader', () => {
    const { container } = render(<Skeleton />)

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('SkeletonLine', () => {
  it('has the height of a row of words', () => {
    const { container } = render(<SkeletonLine />)

    expect(container.firstElementChild).toHaveClass('h-4')
  })
})

describe('SkeletonTitle', () => {
  it('is taller and narrower than a row of words', () => {
    const { container } = render(<SkeletonTitle />)

    expect(container.firstElementChild).toHaveClass('h-6', 'w-1/3')
  })
})