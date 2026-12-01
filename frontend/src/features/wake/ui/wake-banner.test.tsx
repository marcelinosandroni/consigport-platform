import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { probeWake } from '../../../shared/api/health.ts'
import { WAKE_HISTORY_KEY } from '../../../shared/api/wake.ts'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { WakeBanner } from './wake-banner.tsx'

/**
 * The banner of the wake.
 *
 * The probe is the door of the test: what the API answers is given by the
 * mock, and the clock is fake — the schedule of the probes and the
 * heartbeat of the bar are the rule under test, not the wall clock.
 */

vi.mock('../../../shared/api/health.ts', () => ({
  probeWake: vi.fn(),
}))

const mockProbe = vi.mocked(probeWake)

/** Probes that go unanswered, then one that answers. */
const silenceThen = (silentProbes: number) => {
  for (let probe = 0; probe < silentProbes; probe += 1) {
    mockProbe.mockResolvedValueOnce('asleep')
  }
  mockProbe.mockResolvedValueOnce('awake')
}

const renderBanner = () =>
  render(
    <I18nProvider>
      <WakeBanner />
    </I18nProvider>,
  )

/** Flushes the promises and the renders the fake clock schedules. */
const settle = async (milliseconds = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  mockProbe.mockReset()
  globalThis.localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('WakeBanner', () => {
  it('says nothing when the services answer', async () => {
    mockProbe.mockResolvedValue('awake')

    const { container } = renderBanner()
    await settle()

    expect(container.firstChild).toBeNull()
    expect(mockProbe).toHaveBeenCalledTimes(1)
  })

  it('warns that the services are waking and estimates the wait', async () => {
    mockProbe.mockResolvedValue('asleep')

    renderBanner()
    await settle()

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByText('Os serviços estavam dormindo e estão acordando.')).toBeInTheDocument()
    // Without history the estimate is the declared 60 s — said out loud.
    expect(screen.getByText(/Previsão de 60 s/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Progresso do despertar' })).toBeInTheDocument()
  })

  it('moves the bar in the rhythm of the estimate', async () => {
    mockProbe.mockResolvedValue('asleep')

    renderBanner()
    await settle()

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

    // One second of the 60 s estimate: the bar moved, and the silence kept it.
    await settle(1000)

    expect(Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))).toBeGreaterThan(0)
    expect(screen.queryByText('Os serviços não responderam.')).not.toBeInTheDocument()
  })

  it('keeps asking while the services have not answered', async () => {
    mockProbe.mockResolvedValue('asleep')

    renderBanner()
    await settle()
    await settle(2000)
    await settle(2000)

    expect(mockProbe.mock.calls.length).toBeGreaterThanOrEqual(3)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('learns the estimate from the history it wrote', async () => {
    globalThis.localStorage.setItem(WAKE_HISTORY_KEY, JSON.stringify([20_000, 40_000]))
    mockProbe.mockResolvedValue('asleep')

    renderBanner()
    await settle()

    // The average of the two remembered wakes, said with its provenance.
    expect(screen.getByText('Previsão de 30 s, aprendida com os últimos despertares.')).toBeInTheDocument()
  })

  it('disappears when the services answer and remembers how long it took', async () => {
    silenceThen(2)

    renderBanner()
    await settle()
    await settle(2000)
    await settle(2000)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    const history = JSON.parse(globalThis.localStorage.getItem(WAKE_HISTORY_KEY) ?? '[]') as number[]
    expect(history).toHaveLength(1)
    expect(history[0]).toBeGreaterThan(0)
  })

  it('offers a retry when the silence passes the limit', async () => {
    mockProbe.mockResolvedValue('asleep')

    renderBanner()
    await settle()

    // Seventy-five unanswered probes — about two and a half minutes of
    // silence — is a failure.
    await settle(150_000)

    expect(screen.getByText('Os serviços não responderam.')).toBeInTheDocument()
    expect(screen.queryByText('Os serviços estavam dormindo e estão acordando.')).not.toBeInTheDocument()

    // The retry asks again: the failure is not an eternal bar.
    mockProbe.mockResolvedValue('awake')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await settle()

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})