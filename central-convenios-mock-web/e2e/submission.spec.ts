import { expect, test, type Page } from '@playwright/test'

import { expectAttempt, watchAttempts } from './support/attempt.ts'
import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  PROTOCOL,
  REJECTED_AGREEMENT,
  REJECTED_BENEFICIARY,
  selectInstallments,
} from './support/journey.ts'

/**
 * The submission of the operation, through the step the product ships.
 *
 * The screen of the portability is a review step: the reader confirms the
 * selection, fills the receiving account, hears the three sentences that
 * make the submission safe and sends it from the CTA of the simulator. The
 * action behind it is the same one the contract publishes — `202` with the
 * protocol, `422` for a parcel that is not eligible, `400` for an account
 * that does not pass the rules, `409` for a key sent again with another
 * content — and the screen has to name every one of those answers instead
 * of staying silent.
 *
 * This spec drives that step the way a reader does: it never reaches for a
 * class name, and it asserts what the screen says, where it says it and
 * where the reader lands.
 */

/** The CTA that submits the review step: the one the simulator owns. */
const REVIEW_CTA = 'Continuar para portabilidade'

/** The account of the happy path, the same the contract prints. */
const fillAccount = async (page: Page): Promise<void> => {
  await page.getByLabel('Banco').fill('001')
  await page.getByLabel('Agência').fill('1234')
  await page.getByLabel('Conta').fill('56789-0')
  await page.getByLabel('Credor').fill('ConsigPort')
}

/**
 * Sends the operation and waits for the answer of the action itself.
 *
 * The answer travels through the RSC channel: the test waits for the
 * request, not for a sign of the pending state, so a fast replay cannot
 * slip between two observations of the screen.
 */
const sendViaReviewStep = async (page: Page): Promise<void> => {
  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      response.url().includes('/portabilidade_.rsc'),
  )

  await page.getByRole('button', { name: REVIEW_CTA, exact: true }).click()
  await answered
}

test.describe('O envio da operação', () => {
  test('leva a operação criada ao acompanhamento e à trilha de auditoria', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001', 'PAR-002'])
    await fillAccount(page)

    // The review step says what will happen before the reader sends it.
    await expect(page.getByText('Confira os dados: após o envio, a Central leva alguns segundos para confirmar.')).toBeVisible()
    await expect(page.getByText('Reenviar não duplica: a chave de idempotência protege o envio.')).toBeVisible()

    await sendViaReviewStep(page)

    // The success carries the reader to the panel of the operation, with
    // the protocol the Central gave.
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)
    await expect(page.getByText(/^PRT-\d{8}-\d{4}$/)).toBeVisible()

    // The panel follows the operation: the Central confirms and the screen
    // polls until the operation ends.
    await expect(page.getByText('Concluída', { exact: true })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Operação encerrada.', { exact: true })).toBeVisible()

    // The trail is append-only: every state the operation went through, in
    // the order the events were written.
    await page.getByRole('link', { name: 'Ver a trilha de auditoria' }).click()
    await expect(page).toHaveURL(/\/auditoria\?operationId=/)

    const trail = page.getByRole('list').filter({ hasText: 'Operação criada' })
    await expect(trail.getByText('Operação criada')).toBeVisible()
    await expect(trail.getByText('Operação concluída')).toBeVisible()
  })

  test('mostra o motivo quando a Central recusa a operação', async ({ page }) => {
    await authorize(page, REJECTED_BENEFICIARY, REJECTED_AGREEMENT)
    await selectInstallments(page, ['PAR-101'])
    await fillAccount(page)

    await sendViaReviewStep(page)
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)

    // The rejection is a decision of the Central: the screen names the
    // state, the reason and the end of the operation.
    await expect(page.getByText('Rejeitada', { exact: true })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('MARGIN_INSUFFICIENT', { exact: true })).toBeVisible()
    await expect(page.getByText('Operação encerrada.', { exact: true })).toBeVisible()
  })

  test('recusa a operação quando a parcela não é elegível', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    // A selection the agenda half-knows: PAR-001 is offered, PAR-UNKNOWN
    // does not exist in the Central — which is what a closed installment
    // looks like to the API. The review step still renders, and it says the
    // selection went stale.
    await page.goto(
      `/portabilidade?beneficiaryId=${HAPPY_BENEFICIARY}&agreementId=${HAPPY_AGREEMENT}&installments=PAR-001,PAR-UNKNOWN`,
    )
    await expect(
      page.getByText('Uma ou mais parcelas selecionadas não estão mais na sua agenda.'),
    ).toBeVisible()

    await fillAccount(page)

    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().includes('/portabilidade_.rsc') &&
        response.status() !== 0,
    )
    await page.getByRole('button', { name: REVIEW_CTA, exact: true }).click()
    const answer = await answered
    // The answer of the action carries the stable code of the contract.
    expect(await answer.text()).toContain('INSTALLMENT_NOT_ELIGIBLE')

    // The refusal names the code in the catalog of the interface, repeats
    // the message the server gave and creates no operation.
    await expect(page.getByRole('alert')).toContainText('Uma das parcelas não é elegível.')
    await expect(page.getByText('Envio recusado')).toBeVisible()
    await expect(page.getByText('Uma ou mais parcelas não são elegíveis.')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('recusa a conta vazia e nomeia os campos a corrigir', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001'])

    // Whitespace passes the browser's `required` and fails the rules of the
    // contract: the trim is the rule, and the trim happens on the server.
    await page.getByLabel('Banco').fill(' ')
    await page.getByLabel('Agência').fill(' ')
    await page.getByLabel('Conta').fill(' ')
    await page.getByLabel('Credor').fill(' ')

    await sendViaReviewStep(page)

    // Every field is marked invalid, with its own message.
    for (const field of ['bank', 'branch', 'account', 'assigneeCreditor']) {
      await expect(page.locator(`#${field}`)).toHaveAttribute('aria-invalid', 'true')
    }
    await expect(page.locator('#account-error')).toBeVisible()
    await expect(page.locator('#account-error')).toHaveAttribute('role', 'alert')

    // The catalog names the failure of the whole submission, and no
    // operation is created.
    await expect(page.getByText('Os dados enviados não passaram na validação.')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('envia a tentativa com a chave de idempotência que a operação devolve', async ({ page }) => {
    const attempts = await watchAttempts(page)

    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001'])
    await fillAccount(page)

    await sendViaReviewStep(page)

    // Every attempt carries the key the contract requires: without it the
    // API refuses the creation, and the replay of the attempt is what keeps
    // a second submission from becoming a second operation.
    const attempt = expectAttempt(attempts.seen[0])
    expect(attempt.account).toBe('56789-0')

    // The key protected the attempt: the operation came back once, with the
    // protocol the Central gave.
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)
    await expect(page.getByText(/^PRT-\d{8}-\d{4}$/)).toBeVisible()
  })
})