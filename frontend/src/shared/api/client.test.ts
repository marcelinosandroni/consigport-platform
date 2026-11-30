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
