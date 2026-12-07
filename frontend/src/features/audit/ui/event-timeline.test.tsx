import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { EventTimeline } from './event-timeline.tsx'
import type { OperationEvent } from './event-item.tsx'
import { createTranslator } from '../../../shared/i18n/server.ts'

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

describe('EventTimeline', () => {
  it('draws nothing but stays honest for an empty trail', () => {
    render(<EventTimeline locale='pt-BR' t={t} events={[]} />)

    // No event, no invented duration: the count is the only thing said.
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(screen.getByText(/0 eventos registrados/)).toBeInTheDocument()
    expect(screen.queryByText(/duração de/)).not.toBeInTheDocument()
  })

  it('shows every event in chronological order', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 3, newStatus: 'COMPLETED', eventType: 'OPERATION_COMPLETED', details: 'A Central fechou a operação', createdAt: '2026-11-28T10:00:11Z' }),
          event({ eventId: 1, createdAt: '2026-11-28T10:00:05Z' }),
          event({
            eventId: 2,
            previousStatus: 'CREATED',
            newStatus: 'PENDING',
            eventType: 'OPERATION_SUBMITTED',
            details: 'Central aceitou a operação',
            createdAt: '2026-11-28T10:00:06Z',
          }),
        ]}
      />,
    )

    const items = screen.getAllByRole('listitem')

    expect(items).toHaveLength(3)
    expect(within(items[0] as HTMLElement).getByText('Operação criada')).toBeInTheDocument()
    expect(within(items[1] as HTMLElement).getByText('Operação enviada')).toBeInTheDocument()
    expect(within(items[2] as HTMLElement).getByText('Operação concluída')).toBeInTheDocument()
    expect(within(items[2] as HTMLElement).getByText('A Central fechou a operação')).toBeInTheDocument()
  })

  it('shows the type, the statuses, the detail and the time of an event', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({
            eventId: 1,
            previousStatus: 'PENDING',
            newStatus: 'REJECTED',
            eventType: 'OPERATION_REJECTED',
            details: 'A Central rejeitou a operação por margem insuficiente',
            createdAt: '2026-11-28T10:00:05Z',
          }),
        ]}
      />,
    )

    expect(screen.getByText('Operação rejeitada')).toBeInTheDocument()
    expect(
      screen.getByText('A Central rejeitou a operação por margem insuficiente'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Status anterior:.*Em andamento/)).toBeInTheDocument()
    expect(screen.getByText(/Novo status:.*Rejeitada/)).toBeInTheDocument()
    // The instant is 10:00:05Z and the reader is in São Paulo: the audit
    // trail speaks the hour of the reader, in the zone the platform pins
    // (America/Sao_Paulo), never the UTC clock of the API.
    expect(screen.getByText('28 de nov. de 2026, 07:00')).toBeInTheDocument()
  })

  it('says that the trail starts when there is no previous status', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[event({ eventId: 1, previousStatus: null, newStatus: 'CREATED' })]}
      />,
    )

    expect(screen.getByText(/Status anterior:.*Início/)).toBeInTheDocument()
  })

  it('shows the answer of the Central when the event carries one', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({
            eventId: 2,
            previousStatus: 'CREATED',
            newStatus: 'PENDING',
            eventType: 'OPERATION_SUBMITTED',
            rawPayload: { protocolo: 'PRT-20261128-0001' },
          }),
        ]}
      />,
    )

    expect(screen.getByText('Resposta da Central')).toBeInTheDocument()
    expect(screen.getByText(/"protocolo": "PRT-20261128-0001"/)).toBeInTheDocument()
  })

  it('offers no way to edit or delete an event', () => {
    render(
      <EventTimeline locale='pt-BR' t={t} events={[event({ eventId: 1 })]} />,
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('formats the time in the language of the reader', () => {
    render(
      <EventTimeline
        locale='en'
        t={createTranslator('en')}
        events={[event({ eventId: 1 })]}
      />,
    )

    // 10:00:05Z is 7:00 AM in São Paulo — the pinned zone of the platform.
    expect(screen.getByText('Nov 28, 2026, 7:00 AM')).toBeInTheDocument()
    expect(screen.getByText('Operation created')).toBeInTheDocument()
  })

  it('groups the events by the stage they belong to', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 1, eventType: 'OPERATION_CREATED', createdAt: '2026-11-28T10:00:05Z' }),
          event({
            eventId: 2,
            previousStatus: 'CREATED',
            newStatus: 'PENDING',
            eventType: 'OPERATION_SUBMITTED',
            createdAt: '2026-11-28T10:00:06Z',
          }),
          event({
            eventId: 3,
            eventType: 'POLL_ATTEMPT',
            createdAt: '2026-11-28T10:00:07Z',
          }),
          event({
            eventId: 4,
            eventType: 'POLL_ATTEMPT',
            createdAt: '2026-11-28T10:00:08Z',
          }),
          event({
            eventId: 5,
            previousStatus: 'PENDING',
            newStatus: 'COMPLETED',
            eventType: 'OPERATION_COMPLETED',
            createdAt: '2026-11-28T10:00:09Z',
          }),
        ]}
      />,
    )

    // The name of a stage opens the group; inside a group the events sit one
    // under the other without repeating it.
    expect(screen.getByText('Criação')).toBeInTheDocument()
    expect(screen.getByText('Envio')).toBeInTheDocument()
    expect(screen.getAllByText('Acompanhamento')).toHaveLength(1)
    expect(screen.getByText('Conclusão')).toBeInTheDocument()
  })

  it('draws an icon for the kind of each event', () => {
    const { container } = render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 1, eventType: 'OPERATION_CREATED' }),
          event({
            eventId: 2,
            eventType: 'POLL_ATTEMPT',
            createdAt: '2026-11-28T10:00:06Z',
          }),
        ]}
      />,
    )

    // One icon per event, named by its kind: decoration for the eye, and the
    // chip beside it carries the same meaning for the reader of screen.
    const icons = container.querySelectorAll('svg[data-event-type]')
    expect(icons).toHaveLength(2)
    expect(container.querySelector('svg[data-event-type="OPERATION_CREATED"]')).not.toBeNull()
    expect(container.querySelector('svg[data-event-type="POLL_ATTEMPT"]')).not.toBeNull()
  })

  it('numbers the repeated queries of the Central', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 3, eventType: 'POLL_ATTEMPT', createdAt: '2026-11-28T10:00:07Z' }),
          event({
            eventId: 4,
            eventType: 'POLL_ATTEMPT',
            createdAt: '2026-11-28T10:00:08Z',
          }),
        ]}
      />,
    )

    expect(screen.getByText('· Tentativa 1')).toBeInTheDocument()
    expect(screen.getByText('· Tentativa 2')).toBeInTheDocument()
  })

  it('breaks a tie by the sequential identifier, never by the array order', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 2, details: 'segunda no mesmo instante', createdAt: '2026-11-28T10:00:05Z' }),
          event({ eventId: 1, details: 'primeira no mesmo instante', createdAt: '2026-11-28T10:00:05Z' }),
        ]}
      />,
    )

    // The same instant: the event with the smaller id comes first, and the
    // duration of the operation is zero — nothing is invented.
    const items = screen.getAllByRole('listitem')
    expect(within(items[0] as HTMLElement).getByText('primeira no mesmo instante')).toBeInTheDocument()
    expect(screen.getByText(/2 eventos registrados/)).toBeInTheDocument()
    expect(screen.queryByText(/duração de/)).not.toBeInTheDocument()
  })

  it('says no duration for an event whose instant cannot be read', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 1, createdAt: 'not-an-instant' }),
          event({ eventId: 2, eventType: 'OPERATION_SUBMITTED', createdAt: 'not-an-instant' }),
        ]}
      />,
    )

    // A broken instant is not a duration: nothing is invented.
    expect(screen.getByText(/2 eventos registrados/)).toBeInTheDocument()
    expect(screen.queryByText(/duração de/)).not.toBeInTheDocument()
  })

  it('says one event in the singular', () => {
    render(
      <EventTimeline locale='pt-BR' t={t} events={[event({ eventId: 1 })]} />,
    )

    expect(screen.getByText(/1 evento registrado/)).toBeInTheDocument()
  })

  it('counts the events and says how long the operation took', () => {
    render(
      <EventTimeline
        locale='pt-BR'
        t={t}
        events={[
          event({ eventId: 1, createdAt: '2026-11-28T10:00:05Z' }),
          event({
            eventId: 2,
            eventType: 'OPERATION_SUBMITTED',
            createdAt: '2026-11-28T10:00:11Z',
          }),
        ]}
      />,
    )

    // Both numbers are read from the events themselves: the count is the
    // length, the duration is the distance between the first and the last.
    expect(screen.getByText(/2 eventos registrados/)).toBeInTheDocument()
    expect(screen.getByText(/duração de 6 s/)).toBeInTheDocument()
  })
})
