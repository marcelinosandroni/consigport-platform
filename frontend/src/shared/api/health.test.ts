import { afterEach, describe, expect, it, vi } from 'vitest'

import { PROBE_BENEFICIARY_ID, probeWake } from './health.ts'
import { API_BASE_URL } from '../../test/mocks/handlers.ts'

/**
 * The probe with a fetch that answers what the test says.
 *
 * The probe is the door between the screen and the sleeping service: the
 * rule it must obey is simple — an answer, whatever it is, means awake;
 * silence means asleep. A stubbed fetch states both cases without a
 * network.
 */

const url = (): string => `${API_BASE_URL}/api/v1/authorizations/${PROBE_BENEFICIARY_ID}`

const jsonResponse = (status: number): Response =>
  new Response(JSON.stringify({ authorizationId: 'any' }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('probeWake', () => {
  it('asks the API for a known beneficiary', async () => {
    let asked: unknown = null
    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      asked = input
      return jsonResponse(200)
    })
    vi.stubGlobal('fetch', fetchSpy)

    await probeWake({ timeoutMs: 1000 })

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect((asked as Request).url).toBe(url())
  })

  it('is awake when the API answers', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200)))

    await expect(probeWake({ timeoutMs: 1000 })).resolves.toBe('awake')
  })

  it('is awake when the API answers that it does not know the beneficiary', async () => {
    // A 404 is an answer: the service responded. The probe only cares
    // about silence.
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(404)))

    await expect(probeWake({ timeoutMs: 1000 })).resolves.toBe('awake')
  })

  it('is asleep when the connection is refused', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    )

    await expect(probeWake({ timeoutMs: 1000 })).resolves.toBe('asleep')
  })

  it('is asleep when the service does not answer in time', async () => {
    // A service that never answers is what the timeout is for: the probe
    // gives up on it and reports the silence. The signal travels inside
    // the Request the client builds.
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const request = input as Request
        return new Promise<Response>((_resolve, reject) => {
          request.signal.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        })
      }),
    )

    await expect(probeWake({ timeoutMs: 1 })).resolves.toBe('asleep')
  })
})