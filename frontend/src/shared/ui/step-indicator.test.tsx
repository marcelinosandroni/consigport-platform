import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StepIndicator } from './step-indicator.tsx'

const STEPS = ['Buscar', 'Autorizar', 'Parcelas', 'Enviar', 'Acompanhar'] as const

const renderSteps = (current: number) =>
  render(<StepIndicator steps={STEPS} current={current} ariaLabel='Etapas da jornada' />)

describe('StepIndicator', () => {
  it('names the list so a screen reader announces the journey', () => {
    renderSteps(1)

    expect(screen.getByRole('navigation', { name: 'Etapas da jornada' })).toBeInTheDocument()
  })

  it('marks the steps before the current one as done and the next ones as todo', () => {
    const { container } = renderSteps(3)
    const states = Array.from(container.querySelectorAll('li')).map((item) =>
      item.getAttribute('data-state'),
    )

    expect(states).toEqual(['done', 'done', 'current', 'todo', 'todo'])
  })

  it('keeps the current step in the accessible name of each label', () => {
    renderSteps(2)

    expect(screen.getByText('(etapa atual)', { exact: false })).toBeInTheDocument()
  })

  it('renders one item per step, in order', () => {
    renderSteps(1)

    const labels = Array.from(document.querySelectorAll('li')).map((item) =>
      item.textContent?.replace(/\s+/g, ' ').trim(),
    )

    expect(labels).toEqual([
      '1Buscar (etapa atual)',
      '2Autorizar',
      '3Parcelas',
      '4Enviar',
      '5Acompanhar',
    ])
  })

  it('highlights nothing when the current index is out of range', () => {
    const { container } = renderSteps(99)
    const states = Array.from(container.querySelectorAll('li')).map((item) =>
      item.getAttribute('data-state'),
    )

    expect(states).toEqual(['done', 'done', 'done', 'done', 'done'])
  })
})
