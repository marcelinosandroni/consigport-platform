import { expect, type Page } from '@playwright/test'

/**
 * The steps of the journey, shared by the specs.
 *
 * The suite drives the interface the way a person does: it reads the labels
 * the reader sees, it clicks the buttons the screen offers, and it waits for
 * the state the screen announces. Nothing here reaches for a class name — a
 * test that knows the markup breaks the day the design changes.
 */

/**
 * Opens a page and waits for hydration.
 *
 * `page.goto` resolves on load, which is still the server HTML: filling a field
 * then changes the DOM without React noticing, and the screen stays mute for a
 * reason that never happens to a person (who cannot type that fast). Every
 * step of the journey starts here.
 */
export async function gotoHydrated(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await page.waitForSelector('html[data-hydrated="true"]', { state: 'attached' })
}

/** The beneficiary of the happy path: three eligible installments. */
export const HAPPY_BENEFICIARY = 'BEN-001'

/** The agreement of the happy path. */
export const HAPPY_AGREEMENT = 'AGR-001'

/** The beneficiary the Central rejects: the identifier ends in `-REJ`. */
export const REJECTED_BENEFICIARY = 'BEN-REJ'

/** The agreement of the rejected path. */
export const REJECTED_AGREEMENT = 'AGR-003'

/** The beneficiary the Central rejects for insufficient margin. */
export const MARGIN_BENEFICIARY = 'BEN-MARGIN'

/** The agreement of the margin path. */
export const MARGIN_AGREEMENT = 'AGR-004'

/** The beneficiary whose status call the Central delays. */
export const TIMEOUT_BENEFICIARY = 'BEN-TIMEOUT'

/** The agreement of the timeout path. */
export const TIMEOUT_AGREEMENT = 'AGR-005'

/** The beneficiary nobody granted a consent to. */
// A dedicated id: the margin scenario authorizes BEN-MARGIN, and the
// no-consent assertion must hold in every project of the suite.
export const UNAUTHORIZED_BENEFICIARY = 'BEN-NOAUTH'

/** The protocol the Central gives to an operation: `PRT-yyyyMMdd-NNNN`. */
export const PROTOCOL = /PRT-\d{8}-\d{4}/

/**
 * The CTA that submits the review step of the portability screen.
 *
 * The screen is no longer a plain submit form: since the review + simulator
 * step it is a review, and the CTA the reader clicks is the simulator's
 * (`simulator.cta` = "Continuar para portabilidade"). The old
 * `portability.submit` ("Enviar operação") is dead — no production code
 * renders that button any more.
 */
export const REVIEW_CTA = 'Continuar para portabilidade'

/**
 * Registers the opt-in and waits for the agenda to take its place.
 *
 * @param page the page of the test
 * @param beneficiaryId the beneficiary who grants the consent
 * @param agreementId the agreement covered by the consent
 */
export async function authorize(
  page: Page,
  beneficiaryId: string,
  agreementId: string,
): Promise<void> {
  await page.goto('/autorizacao')

  await page.getByLabel('Beneficiário').fill(beneficiaryId)
  await page.getByLabel('Convênio').fill(agreementId)

  // O opt-in é explícito: o botão só habilita depois que o titular marca.
  await page.getByRole('checkbox', { name: /autorizo a consulta/i }).check()

  await page.getByRole('button', { name: 'Autorizar' }).click()

  // The consent carries the reader to the agenda of the beneficiary.
  await expect(page).toHaveURL(new RegExp(`/agenda\\?beneficiaryId=${beneficiaryId}`))
  await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toBeVisible()
}

/**
 * Chooses the installments and carries the reader to the portability screen.
 *
 * @param page the page of the test
 * @param installmentIds the installments the reader chooses
 */
export async function selectInstallments(
  page: Page,
  installmentIds: readonly string[],
): Promise<void> {
  for (const installmentId of installmentIds) {
    await page.getByLabel(`Selecionar a parcela ${installmentId}`).check()
  }

  await page.getByRole('button', { name: 'Continuar para a portabilidade' }).click()
  await expect(page).toHaveURL(/\/portabilidade\?/)
  await expect(page.getByLabel('Banco')).toBeVisible()
}

/**
 * Selects the first eligible installment exposed by the agenda and advances
 * to the portability screen. Returns the id of the selected installment.
 *
 * In the live environment the set of installments varies per beneficiary, so
 * the test cannot rely on a hard-coded id (e.g. PAR-001). The checkbox's own
 * accessible name is the source of truth.
 *
 * @param page the page of the test
 * @returns the id of the selected installment
 */
export async function selectFirstInstallment(page: Page): Promise<string> {
  const checkbox = page.getByRole('checkbox', { name: /Selecionar a parcela / }).first()
  await expect(checkbox).toBeVisible()
  const name = (await checkbox.getAttribute('aria-label')) ?? ''
  const match = name.match(/Selecionar a parcela (.+)/)
  const installmentId = match?.[1] ?? ''
  await checkbox.check()
  await page.getByRole('button', { name: 'Continuar para a portabilidade' }).click()
  await expect(page).toHaveURL(/\/portabilidade\?/)
  await expect(page.getByLabel('Banco')).toBeVisible()
  return installmentId
}

/**
 * Sends the operation and waits for the answer of the server.
 *
 * The action answers through the RSC channel, and the answer of a replayed
 * attempt is fast enough to slip between two observations of the screen: the
 * test waits for the request itself, not for a sign of the pending state.
 *
 * @param page the page of the test
 */
export async function sendOperation(page: Page): Promise<void> {
  const submit = page.getByRole('button', { name: REVIEW_CTA, exact: true })
  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' && response.url().includes('/portabilidade_.rsc'),
  )

  await submit.click()
  await answered
}

/**
 * Fills the receiving account and sends the operation.
 *
 * @param page the page of the test
 * @returns the protocol the Central gave to the operation
 */
export async function submitOperation(page: Page): Promise<string> {
  await page.getByLabel('Banco').fill('001')
  await page.getByLabel('Agência').fill('1234')
  await page.getByLabel('Conta').fill('56789-0')
  await page.getByLabel('Credor').fill('ConsigPort')

  await sendOperation(page)

  // The success carries the reader to the panel of the operation, where the
  // protocol the Central gave stands on its own — read it there rather than
  // from the transient success card the review step flashes before it
  // navigates away.
  await expect(page).toHaveURL(/\/operacoes\?operationId=/)
  await expect(page.getByText(/^PRT-\d{8}-\d{4}$/)).toBeVisible()

  const protocol = PROTOCOL.exec(
    (await page.getByText(/^PRT-\d{8}-\d{4}$/).first().textContent()) ?? '',
  )?.[0]
  expect(protocol, 'the operation must come back with a protocol').toBeDefined()

  return protocol ?? ''
}
