import { expect, test } from './support/test'

/**
 * The smoke of the deployed production.
 *
 * The job that runs this suite waits for the deploy to finish and then proves
 * the PUBLIC stack: the front on the Vercel, the API and the Central mock on
 * their public URLs. What is proven here is the wiring an evaluator touches —
 * a broken base URL, a CORS that refuses the origin, a service that never came
 * up, a wake that never ends.
 *
 * The writes are the ones that can be repeated safely: the authorization is
 * idempotent (BR-02) and the mock re-seeds on every boot. No operation is
 * submitted here — the submission path is proven in the suite of the contract,
 * against the stack the CI builds; this suite must not put data in the
 * production database that nobody asked for.
 */

const FRONT_URL = process.env.E2E_PRODUCTION_FRONT_URL ?? 'https://consigport.vercel.app'
const API_URL = process.env.E2E_PRODUCTION_API_URL ?? 'https://consigport-api-2mdv.onrender.com'
const MOCK_URL = process.env.E2E_PRODUCTION_MOCK_URL ?? 'https://consigport-central-mock-2mdv.onrender.com'

/** The pair of the demo, the same the documentation prints. */
const BENEFICIARY = 'BEN-001'
const AGREEMENT = 'AGR-001'

// The free plan sleeps: the first call of a cold service takes seconds and the
// boot of the backend took 118 seconds in the worst case measured. The suite
// waits for the wake instead of failing on it.
test.describe.configure({ timeout: 300_000 })
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(60_000)
})

/** The front answers with the approved copy, not a white screen. */
test('the front paints the single door', async ({ page }) => {
  await page.goto(FRONT_URL)

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /Encontrar beneficiário/ }).first()).toHaveAttribute(
    'href',
    '/busca',
  )
})

/** The three languages answer — the selector rerenders the screen. */
test('the languages of the interface answer', async ({ page }) => {
  await page.goto(FRONT_URL)

  await page.getByRole('combobox').selectOption('es')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('link', { name: /Encontrar beneficiario/ }).first()).toBeVisible()

  await page.getByRole('combobox').selectOption('en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('link', { name: /Find beneficiary/ }).first()).toBeVisible()
})

/**
 * The whole chain, driven by the browser the way the owner drives it.
 *
 * The consent is repeated (idempotent), the agenda is read with the language
 * of the reader, and the table is the one the design approved. If any link of
 * the chain is broken — the base URL of the build, the CORS of the API, the
 * wake that never ends — the parcels do not appear and the suite says so.
 */
test('browser to api to Central: the consent and the agenda answer', async ({ page }) => {
  await page.goto(`${FRONT_URL}/autorizacao`)
  await page.getByLabel('Beneficiário').fill(BENEFICIARY)
  await page.getByLabel('Convênio').fill(AGREEMENT)
  // Explicit consent (LC 214): the submit stays disabled until it is checked.
  await page.getByRole('checkbox', { name: /autorizo a consulta/i }).check()
  await page.getByRole('button', { name: 'Autorizar' }).click()

  await expect(page).toHaveURL(new RegExp(`/agenda\\?beneficiaryId=${BENEFICIARY}`))
  // The wake may paint the shell first: the hydration brings the table.
  await expect(page.getByText('PAR-001').first()).toBeVisible()
  await expect(page.getByText('PAR-002').first()).toBeVisible()
  await expect(page.getByText('PAR-003').first()).toBeVisible()
  // The approved table: the chip names the situation of the installment.
  await expect(page.getByText('ELEGÍVEL').first()).toBeVisible()
})

/** No unhandled exception in the console during the chain. */
test('the console stays clean during the chain', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(`console: ${message.text()}`)
    }
  })

  await page.goto(FRONT_URL)
  await page.goto(`${FRONT_URL}/agenda?beneficiaryId=${BENEFICIARY}`)
  await expect(page.getByText('PAR-001').first()).toBeVisible({ timeout: 180_000 })

  expect(problems).toEqual([])
})

/** The two services of the stack answer their health probe directly. */
test('the API and the Central answer their health', async ({ request }) => {
  const api = await request.get(`${API_URL}/actuator/health`)
  expect(api.status()).toBe(200)
  expect((await api.json()) as { status: string }).toMatchObject({ status: 'UP' })

  const mock = await request.get(`${MOCK_URL}/actuator/health`)
  expect(mock.status()).toBe(200)
  expect((await mock.json()) as { status: string }).toMatchObject({ status: 'UP' })
})

/**
 * The contract is public: the evaluator reads the API instead of asking.
 *
 * The springdoc OpenAPI document is the same one the dynamic test of the CI
 * signs; a deploy that lost the actuator or the docs would fail here.
 */
test('the OpenAPI document of the API is public', async ({ request }) => {
  const docs = await request.get(`${API_URL}/v3/api-docs`)
  expect(docs.status()).toBe(200)

  const document = (await docs.json()) as { paths?: Record<string, unknown> }
  expect(Object.keys(document.paths ?? {}).length).toBeGreaterThan(0)
  expect(document.paths).toHaveProperty('/api/v1/beneficiaries/{beneficiaryId}/agenda')
})
