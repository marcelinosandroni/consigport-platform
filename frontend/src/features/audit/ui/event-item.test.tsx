import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { EventItem, eventStage, stageKey, type OperationEvent } from './event-item.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'

/**
 * One event of the trail: a node on a hairline rail. The card carries the
 * kind, the time, the statuses and — when the Central left one — the whole
 * answer it gave. An event the contract adds tomorrow is read as one more
 * follow-up step, never dropped.
 */

const t = createTranslator('pt-BR')

const event = (init: Partial<OperationEvent> & { eventId: number }): OperationEvent => ({
  previousStatus: null,
  newStatus: 'CREATED',
  eventType: 'OPERATION_CREATED',
  details: 'Operação criada com 2 parcelas',
  rawPayload: null,
  createdAt: '2026-11-28T10:00:05Z',
  ...init,
})

describe('eventStage', () => {
  it('files every event of the contract into its stage', () => {
    expect(eventStage(event({ eventId: 1, eventType: 'OPERATION_CREATED' }))).toBe('created')
    expect(eventStage(event({ eventId: 1, eventType: 'OPERATION_SUBMITTED' }))).toBe('submitted')
    expect(eventStage(event({ eventId: 1, eventType: 'POLL_ATTEMPT' }))).toBe('followUp')
    expect(eventStage(event({ eventId: 1, eventType: 'OPERATION_COMPLETED' }))).toBe('concluded')
    expect(eventStage(event({ eventId: 1, eventType: 'OPERATION_REJECTED' }))).toBe('failed')
    expect(stageKey('concluded')).toBe('audit.stageConcluded')
  })

  it('files an event the contract adds tomorrow into the follow-up', () => {
    const tomorrow = event({ eventId: 1, eventType: 'SOMETHING_NEW' as OperationEvent['eventType'] })
    expect(eventStage(tomorrow)).toBe('followUp')
  })
})

describe('EventItem', () => {
  it('shows the kind, the time and the statuses of the event', () => {
    render(
      <EventItem
        event={event({
          eventId: 7,
          previousStatus: 'CREATED',
          newStatus: 'PENDING',
          eventType: 'OPERATION_SUBMITTED',
        })}
        locale='pt-BR'
        t={t}
      />,
    )

    expect(screen.getByText('Operação enviada')).toBeInTheDocument()
    expect(screen.getByText('#EVT-07')).toBeInTheDocument()
    expect(screen.getByText(/Status anterior:.*Criada/)).toBeInTheDocument()
    expect(screen.getByText(/Novo status:.*Em andamento/)).toBeInTheDocument()
  })

  it('numbers the repeated query of the Central', () => {
    render(
      <EventItem
        event={event({ eventId: 3, eventType: 'POLL_ATTEMPT' })}
        locale='pt-BR'
        t={t}
        attempt={2}
      />,
    )

    expect(screen.getByText('· Tentativa 2')).toBeInTheDocument()
  })

  it('opens the answer of the Central when the event carries one', () => {
    render(
      <EventItem
        event={event({ eventId: 2, eventType: 'OPERATION_SUBMITTED', rawPayload: { protocolo: 'PRT-1' } })}
        locale='pt-BR'
        t={t}
      />,
    )

    expect(screen.getByText('Resposta da Central')).toBeInTheDocument()
    expect(screen.getByText(/"protocolo": "PRT-1"/)).toBeInTheDocument()
  })

  it('stays quiet about the payload when the event carries none', () => {
    render(<EventItem event={event({ eventId: 1 })} locale='pt-BR' t={t} />)

    expect(screen.queryByText('Resposta da Central')).not.toBeInTheDocument()
  })

  it('draws the connector for every event but the last one', () => {
    const { container, rerender } = render(
      <EventItem event={event({ eventId: 1 })} locale='pt-BR' t={t} final={false} />,
    )

    expect(container.querySelector('.absolute.left-3')).not.toBeNull()

    rerender(<EventItem event={event({ eventId: 1 })} locale='pt-BR' t={t} final />)

    expect(container.querySelector('.absolute.left-3')).toBeNull()
  })

  it('shows the name of the stage only where a stage begins', () => {
    render(
      <EventItem
        event={event({ eventId: 1 })}
        locale='pt-BR'
        t={t}
        stageLabel='Criação'
      />,
    )

    expect(screen.getByText('Criação')).toBeInTheDocument()
  })

  it('shows a status the platform does not know as the raw state, not a hole', () => {
    render(
      <EventItem
        event={event({
          eventId: 8,
          previousStatus: 'WEIRD' as OperationEvent['previousStatus'],
          newStatus: 'WEIRD' as OperationEvent['newStatus'],
        })}
        locale='pt-BR'
        t={t}
      />,
    )

    // No label is invented for a status outside the vocabulary: the raw
    // state itself appears, previous and new.
    expect(screen.getByText(/Status anterior:.*WEIRD/)).toBeInTheDocument()
    expect(screen.getByText(/Novo status:.*WEIRD/)).toBeInTheDocument()
  })

  it('draws the plain node of an event the contract adds tomorrow', () => {
    render(
      <EventItem
        event={event({ eventId: 1, eventType: 'SOMETHING_NEW' as OperationEvent['eventType'] })}
        locale='pt-BR'
        t={t}
      />,
    )

    // The kind is named by the chip; the icon is the plain node, not one
    // of the known shapes.
    const icon = document.querySelector('svg[data-event-type="SOMETHING_NEW"]')
    expect(icon).not.toBeNull()
    expect(icon?.querySelector('circle')).not.toBeNull()
  })
})