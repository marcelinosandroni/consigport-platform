import { describe, expect, it } from 'vitest'

import { DEFAULT_API_BASE_URL, readApi, resolveApiBaseUrl } from './client.ts'

describe('resolveApiBaseUrl', () => {
  it('uses the configured URL of the environment', () => {
    expect(resolveApiBaseUrl({ VITE_API_BASE_URL: 'https://api.consigport.example' })).toBe(
      'https://api.consigport.example',
    )
  })

  it('falls back to the local API when the environment says nothing', () => {
    expect(resolveApiBaseUrl({})).toBe(DEFAULT_API_BASE_URL)
  })

  it('falls back to the local API when the environment is blank', () => {
    expect(resolveApiBaseUrl({ VITE_API_BASE_URL: '   ' })).toBe(DEFAULT_API_BASE_URL)
  })

  it('removes the trailing slash so the paths never double it', () => {
    expect(resolveApiBaseUrl({ VITE_API_BASE_URL: 'https://api.consigport.example/' })).toBe(
      'https://api.consigport.example',
    )
  })
})

describe('readApi', () => {
  it('hands the data when the API answers', async () => {
    const outcome = await readApi(async () => ({ data: { beneficiaryId: 'BEN-001' } }))

    expect(outcome).toEqual({ kind: 'data', data: { beneficiaryId: 'BEN-001' }, status: 200 })
  })

  it('hands the mapped failure when the API answers with an error', async () => {
    const outcome = await readApi(async () => ({
      error: { code: 'BENEFICIARY_NOT_FOUND', message: 'A Central não conhece o beneficiário.' },
    }))

    expect(outcome).toMatchObject({
      kind: 'failure',
      failure: { code: 'BENEFICIARY_NOT_FOUND', message: 'A Central não conhece o beneficiário.' },
    })
  })

  it('is silence when the platform itself answers 502/503 — the boot page', async () => {
    // The Render router answers its own HTML page while the service boots: a
    // body that is not the contract is not an answer, so the reader keeps
    // asking (the cold start measured in production took 118 seconds).
    const outcome = await readApi(async () => ({
      error: '<html><body>service is starting</body></html>',
      response: new Response(null, { status: 502 }),
    }))

    expect(outcome).toEqual({ kind: 'silence' })
  })

  it('names the failure when the 503 IS the contract — the Central asleep', async () => {
    const outcome = await readApi(async () => ({
      error: { code: 'CENTRAL_UNAVAILABLE', message: 'A Central está indisponível.' },
      response: new Response(null, { status: 503 }),
    }))

    expect(outcome.kind).toBe('failure')
    if (outcome.kind === 'failure') {
      expect(outcome.failure.code).toBe('CENTRAL_UNAVAILABLE')
    }
  })

  it('is silence when the request throws — a timeout or a refused connection', async () => {
    const outcome = await readApi(async () => {
      throw new TypeError('fetch failed')
    })

    expect(outcome).toEqual({ kind: 'silence' })
  })

  it('gives the request a signal that cancels it', async () => {
    let seen: AbortSignal | undefined
    const outcome = await readApi(async (signal) => {
      seen = signal
      return { data: 'ok' }
    }, 1000)

    expect(outcome).toEqual({ kind: 'data', data: 'ok', status: 200 })
    expect(seen).toBeInstanceOf(AbortSignal)
    expect(seen?.aborted).toBe(false)
  })
})
