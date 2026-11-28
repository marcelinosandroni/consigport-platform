// @ts-check
import http from 'k6/http'
import { check } from 'k6'
import { Counter } from 'k6/metrics'
import exec from 'k6/execution'
import { idempotencyKey } from './idempotency.js'
import { htmlReport } from './report.js'

/**
 * The sustained load test of the API.
 *
 * Fifty virtual users walk the journey of the titular against the running
 * stack for a few minutes: the agenda of discounts, the reading of the state
 * of an operation and, every ten attempts, the creation of a new operation.
 * The mix is read-heavy on purpose — a load test that only creates operations
 * measures the write path and nothing else.
 *
 * The test measures what the phase declares — the share of failed requests
 * and the latency of the percentiles — and publishes the summary as an HTML
 * report.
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

/**
 * Every tenth attempt creates an operation; the others read.
 *
 * The protocol of the Central has four digits (`^PRT-[0-9]{8}-[0-9]{4}$` no
 * contrato da Central): a carga que criasse milhares de operações empurraria
 * a sequência da Central simulada para fora do padrão que o contrato declara.
 */
const CREATION_EVERY = 10

/** The operations the API accepted. */
const accepted = new Counter('operations_accepted')

/** The requests the API refused. */
const refused = new Counter('requests_refused')

/** The last operation this virtual user created. */
let lastOperationId = ''

export const options = {
  // The report shows the percentiles the phase reads.
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  scenarios: {
    load: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 50 },
        { duration: '2m', target: 50 },
        { duration: '30s', target: 0 },
      ],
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
 * Walks the journey of the titular under load.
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

  if (exec.scenario.iterationInTest % CREATION_EVERY === 0) {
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
      lastOperationId = creation.json('operationId')
    } else {
      refused.add(1)
    }
  }

  if (lastOperationId !== '') {
    const status = http.get(`${BASE_URL}/api/v1/portability-operations/${lastOperationId}`, { headers })
    check(status, {
      'the operation answers with 200': (response) => response.status === 200,
    })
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
