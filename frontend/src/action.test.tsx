import { describe, expect, it } from 'vitest'

import { getServerCounter, updateServerCounter } from './action.tsx'

/**
 * The server action of the client counter: the click travels to the server,
 * the server owns the number. The directive 'use server' is inert under
 * vitest, so the rule is proven by calling the action itself.
 */

describe('the server counter', () => {
  it('starts at zero', async () => {
    await expect(getServerCounter()).resolves.toBe(0)
  })

  it('applies the change the reader asked for', async () => {
    await updateServerCounter(3)

    await expect(getServerCounter()).resolves.toBe(3)

    await updateServerCounter(-1)

    await expect(getServerCounter()).resolves.toBe(2)
  })
})