/**
 * The health probe.
 *
 * The public contract has no health route, and adding one is not this
 * phase's call: the probe asks the cheapest public GET instead — a read
 * that answers `200` for a known beneficiary and `404` for a stranger.
 * Both mean the same thing for the wake: the service answered. Only
 * silence — a timeout or a refused connection — means it is asleep.
 */

import { createApiClient, resolveApiBaseUrl } from './client.ts'
import { PROBE_TIMEOUT_MS } from './wake.ts'
import type { SupportedLocale } from '../i18n/locales.ts'

/** The beneficiary the probe asks about: known, so the answer is quiet. */
export const PROBE_BENEFICIARY_ID = 'BEN-001'

/** What a single probe heard. */
export type WakeOutcome = 'awake' | 'asleep'

export type ProbeWakeOptions = {
  /** How long the probe waits for an answer. */
  readonly timeoutMs?: number
  /** The language the API is asked in — the probe speaks the same one. */
  readonly locale?: SupportedLocale
  /** The root of the API, when the caller knows it. */
  readonly baseUrl?: string
}

/**
 * Asks the API if it is awake.
 *
 * Any HTTP answer — `200`, `404`, even a mapped error — is a service that
 * responded. A timeout or a refused connection is a service that is not
 * answering yet: the wake is in progress, or the service is down. The
 * caller tells the two apart with {@link classifyWake}, from how many
 * probes in a row went unanswered.
 */
export const probeWake = async (options: ProbeWakeOptions = {}): Promise<WakeOutcome> => {
  const { timeoutMs = PROBE_TIMEOUT_MS, locale, baseUrl } = options
  const client = createApiClient(baseUrl ?? resolveApiBaseUrl(), locale)

  try {
    const { response } = await client.GET('/api/v1/authorizations/{beneficiaryId}', {
      params: { path: { beneficiaryId: PROBE_BENEFICIARY_ID } },
      signal: AbortSignal.timeout(timeoutMs),
    })

    return response === undefined ? 'asleep' : 'awake'
  } catch {
    // A refused connection and an aborted request land here: the service
    // is not answering, which is the only thing the probe needs to know.
    return 'asleep'
  }
}