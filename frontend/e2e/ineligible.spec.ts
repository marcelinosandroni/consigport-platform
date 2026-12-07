import { expect, test } from '@playwright/test'

import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  REVIEW_CTA,
} from './support/journey.ts'

/**
 * The installment the API refuses.
 *
 * The agenda only offers what is `OPEN`, but the URL is part of the contract:
 * a selection that arrives with an installment the Central does not have — a
 * closed one, or one from another beneficiary — is refused by the API with
 * `422 INSTALLMENT_NOT_ELIGIBLE`. The screen names the refusal instead of
 * silently accepting an operation that can never conclude.
 *
 * The portability screen is the review step: the reader fills the receiving
 * account and sends from the simulator's CTA (`simulator.cta` = "Continuar
 * para portabilidade"), not from a plain submit button.
 */

const UNKNOWN_INSTALLMENT = 'PAR-UNKNOWN'

test.describe('A parcela não elegível', () => {
  test('recusa a operação quando a parcela não é elegível', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    // A selection the agenda half-knows: PAR-001 is offered, PAR-UNKNOWN does
    // not exist in the Central — which is what a closed installment looks like
    // to the API. The form renders (the selection is not entirely gone) and
    // the refusal names the installment the contract refuses.
    await page.goto(
      `/portabilidade?beneficiaryId=${HAPPY_BENEFICIARY}&agreementId=${HAPPY_AGREEMENT}&installments=PAR-001,${UNKNOWN_INSTALLMENT}`,
    )

    await page.getByLabel('Banco').fill('001')
    await page.getByLabel('Agência').fill('1234')
    await page.getByLabel('Conta').fill('56789-0')
    await page.getByLabel('Credor').fill('ConsigPort')

    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().includes('/portabilidade_.rsc') &&
        response.status() !== 0,
    )
    await page.getByRole('button', { name: REVIEW_CTA, exact: true }).click()
    const answer = await answered
    expect(await answer.text()).toContain('INSTALLMENT_NOT_ELIGIBLE')

    // The refusal names the stable code of the contract, and no operation is
    // created: the success panel never appears.
    await expect(page.getByRole('alert')).toContainText('Uma das parcelas não é elegível.')
    await expect(page.getByText('Envio recusado')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })
})