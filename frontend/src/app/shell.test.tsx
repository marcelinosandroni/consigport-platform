import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Shell } from './shell.tsx'

/**
 * The shell of every screen. The wake banner is a production concern: the
 * environment says when the services sleep, and the shell obeys. The test
 * proves both halves of that decision — with the flag on the banner is on
 * the screen, with it off the screen stays quiet.
 */

const renderShell = () =>
  render(
    <Shell pathname='/' locale='pt-BR'>
      <p>o conteúdo</p>
    </Shell>,
  )

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('Shell', () => {
  it('keeps the wake banner out while the services never sleep', () => {
    vi.stubEnv('VITE_WAKE_ENABLED', 'false')

    renderShell()

    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('o conteúdo')).toBeInTheDocument()
  })

  it('shows the wake banner when the environment says the services sleep', async () => {
    vi.stubEnv('VITE_WAKE_ENABLED', 'true')
    // The services are asleep: the first probe goes unanswered.
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed')
    })

    renderShell()

    // The banner announces the wake of the sleeping services (Render free tier).
    expect(await screen.findByRole('status')).toBeInTheDocument()
  })
})