import { render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { HomePage } from './home.tsx'
import { createTranslator } from '../../shared/i18n/server.ts'
import { server } from '../../test/mocks/server.ts'

/**
 * The landing page is static: nothing is asked of the API while the
 * services sleep, and the screen is complete anyway.
 *
 * The proof is the silence: the fake API refuses every request it does
 * not know, and this render makes none.
 */

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HomePage', () => {
  it('asks nothing of the API', async () => {
    let requests = 0
    server.events.on('request:start', () => {
      requests += 1
    })

    render(<HomePage t={createTranslator('pt-BR')} />)

    // The render is synchronous and total: no fetch, no await, no blank.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Portabilidade de convênios sem fricção',
    )
    expect(screen.getByRole('link', { name: 'Nova portabilidade' })).toHaveAttribute(
      'href',
      '/autorizacao',
    )
    expect(requests).toBe(0)
  })
})