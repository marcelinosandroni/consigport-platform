import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Progress } from './progress.tsx'

describe('Progress', () => {
  it('announces the value it was given', () => {
    render(<Progress value={0.42} />)

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42')
  })

  it('keeps the value inside the bar', () => {
    const { rerender } = render(<Progress value={-1} />)

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

    rerender(<Progress value={2.5} />)

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  })

  it('moves the fill in the rhythm of the value', () => {
    render(<Progress value={0.5} />)

    // The fill is the only child: its width is the value of the bar.
    const fill = screen.getByRole('progressbar').firstElementChild
    expect(fill).toHaveStyle({ width: '50%' })
  })

  it('takes the name the reader hears for the bar', () => {
    render(<Progress value={0.1} aria-label='Progresso do despertar' />)

    expect(screen.getByRole('progressbar', { name: 'Progresso do despertar' })).toBeInTheDocument()
  })

  it('draws nothing when there is no value to draw', () => {
    render(<Progress value={Number.NaN} />)

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })
})