// @ts-check
import http from 'k6/http'
import { check } from 'k6'
import { Counter } from 'k6/metrics'
import { idempotencyKey } from './idempotency.js'
import { htmlReport } from './report.js'

/**
 * The smoke test of the API under a little load.
 *
 * Five virtual users walk the journey of the titular against the running
 * stack: the consent, the agenda of discounts, the creation of the operation
 * and the reading of its state and of its trail. The test proves that the API
 * answers within the limits the phase declares — it does not measure the
 * capacity of the system.
 *
 * The limits come from `docs/adr/0006-gitflow-ci-cd-docker-e-performance.md`:
 * `http_req_failed < 1%` and `p95 < 800 ms`.
 */

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080'

/** The beneficiary of the journey: three eligible installments. */
const BENEFICIARY_ID = __ENV.BENEFICIARY_ID || 'BEN-001'

/** The agreement covered by the consent. */
const AGREEMENT_ID = __ENV.AGREEMENT_ID || 'AGR-001'

/** The installments the operation carries. */
const INSTALLMENT_IDS = (__ENV.INSTALLMENT_IDS || 'PAR-001,PAR-002').split(',')

/** The operations the API accepted. */
const accepted = new Counter('operations_accepted')

/** The requests the API refused. */
const refused = new Counter('requests_refused')

export const options = {
  // The report shows the percentiles the phase reads.
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  scenarios: {
    smoke: {
      executor: 'constant-vus',
      vus: 5,
      duration: '30s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
    // The test has to talk to the API: a script that fails before the first
    // request would pass the thresholds with no data at all.
    http_reqs: ['count>0'],
    checks: ['rate>0.99'],
  },
}

/**
 * Registers the consent of the beneficiary.
 *
 * The API keeps the state of the operation: without the opt-in, the creation
 * of the operation is refused with 403. The consent is idempotent, so it can
 * be registered before every run.
 */
export function setup() {
  const response = http.post(
    `${BASE_URL}/api/v1/authorizations`,
    JSON.stringify({ beneficiaryId: BENEFICIARY_ID, agreementId: AGREEMENT_ID }),
    { headers: { 'Content-Type': 'application/json', 'Accept-Language': 'pt-BR' } },
  )

  if (response.status !== 200 && response.status !== 201) {
    throw new Error(`the consent was refused with ${response.status}: ${response.body}`)
  }

  return { beneficiaryId: BENEFICIARY_ID, agreementId: AGREEMENT_ID }
}

/**
 * Walks the journey of the titular.
 *
 * @param {{ beneficiaryId: string, agreementId: string }} data the data of the setup
 */
export default function (data) {
  const headers = { 'Accept-Language': 'pt-BR' }
  const json = { headers: { ...headers, 'Content-Type': 'application/json' } }

  const agenda = http.get(`${BASE_URL}/api/v1/beneficiaries/${data.beneficiaryId}/agenda`, { headers })
  check(agenda, {
    'the agenda answers with 200': (response) => response.status === 200,
  })

  const creation = http.post(
    `${BASE_URL}/api/v1/portability-operations`,
    JSON.stringify({
      beneficiaryId: data.beneficiaryId,
      agreementId: data.agreementId,
      installmentIds: INSTALLMENT_IDS,
      assigneeCreditor: 'ConsigPort',
      receivingAccount: { bank: '001', branch: '1234', account: '56789-0' },
    }),
    { ...json, headers: { ...json.headers, 'Idempotency-Key': idempotencyKey() } },
  )

  check(creation, {
    'the operation is accepted with 202': (response) => response.status === 202,
  })

  if (creation.status === 202) {
    accepted.add(1)
    const operationId = creation.json('operationId')

    const status = http.get(`${BASE_URL}/api/v1/portability-operations/${operationId}`, { headers })
    check(status, {
      'the operation answers with 200': (response) => response.status === 200,
    })

    const events = http.get(`${BASE_URL}/api/v1/portability-operations/${operationId}/events`, {
      headers,
    })
    check(events, {
      'the trail answers with 200': (response) => response.status === 200,
    })
  } else {
    refused.add(1)
  }
}

/**
 * Writes the report of the run.
 *
 * @param {object} summary the summary of the run
 * @returns {{ 'k6-report.html': string }} the report of the run
 */
export function handleSummary(summary) {
  return { 'k6-report.html': htmlReport(summary) }
}
