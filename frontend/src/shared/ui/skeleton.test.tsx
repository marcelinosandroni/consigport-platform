import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Skeleton, SkeletonText } from './skeleton.tsx'

describe('Skeleton', () => {
  it('holds its shape and hides itself from the assistive technology', () => {
    render(<Skeleton data-testid='placeholder' />)

    const placeholder = screen.getByTestId('placeholder')
    expect(placeholder).toHaveAttribute('aria-hidden', 'true')
    expect(placeholder).toHaveClass('animate-pulse', 'bg-surface-container')
  })

  it('wears the classes the caller gives it', () => {
    render(<Skeleton data-testid='placeholder' className='h-4 w-2/3' />)

    expect(screen.getByTestId('placeholder')).toHaveClass('h-4', 'w-2/3')
  })
})

describe('SkeletonText', () => {
  it('draws three lines by default, the last one shorter', () => {
    const { container } = render(<SkeletonText />)

    const lines = container.querySelectorAll('[aria-hidden="true"]')
    expect(lines).toHaveLength(3)
    expect(lines[2]).toHaveClass('w-2/3')
    expect(lines[0]).not.toHaveClass('w-2/3')
  })

  it('draws as many lines as the caller asks for', () => {
    const { container } = render(<SkeletonText lines={2} />)

    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2)
  })
})