import { expect, test, type Page } from './support/test'

/**
 * The consent, repeated.
 *
 * The pair `(beneficiaryId, agreementId)` is unique: the contract answers a
 * repeated opt-in with the authorization that already exists — `200` with
 * the same record — instead of creating another one. The screen has to say
 * so, because a reader who authorizes twice is not making a mistake: the
 * agenda that opens is the same one, and the screen names what happened
 * instead of pretending the consent is news.
 */

/** The beneficiary of the demo whose consent the suite can repeat safely. */
const BENEFICIARY = 'BEN-TIMEOUT'

/** The agreement that belongs to him. */
const AGREEMENT = 'AGR-005'

const fillConsent = async (page: Page): Promise<void> => {
  await page.getByLabel('Beneficiário').fill(BENEFICIARY)
  await page.getByLabel('Convênio').fill(AGREEMENT)
  // O opt-in é explícito: sem o visto o botão fica desabilitado e o clique
  // espera para sempre — foi assim que este spec travou.
  await page.getByRole('checkbox', { name: /autorizo a consulta/i }).check()
}

/**
 * Sends the consent and returns the answer of the action itself.
 *
 * The screen that answers a consent says what happened and moves on at
 * once: the request that would carry the reader to the agenda is kept
 * waiting, so the sentence the form shows is read instead of blinked.
 */
const sendConsent = async (page: Page): Promise<string> => {
  await page.route('**/agenda_.rsc*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500))
    await route.continue()
  })

  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' && response.url().includes('/autorizacao_.rsc'),
  )

  await page.getByRole('button', { name: 'Autorizar' }).click()
  const answer = await answered
  return answer.text()
}

test.describe('O consentimento repetido', () => {
  test('o opt-in repetido devolve a autorização que já existia', async ({ page }) => {
    await page.goto('/autorizacao')
    await fillConsent(page)

    // The first registration opens the agenda of the beneficiary.
    await sendConsent(page)
    await expect(page).toHaveURL(new RegExp(`/agenda\\?beneficiaryId=${BENEFICIARY}`))
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toBeVisible()

    // The repeat: the same pair, the same answer. The screen names the
    // authorization that already existed...
    await page.goto('/autorizacao')
    await fillConsent(page)
    const replay = expect(page.getByRole('status')).toContainText(
      'O consentimento já estava registrado.',
    )
    const answer = await sendConsent(page)
    await replay

    // ...and the action itself says what the API answered: the consent was
    // not created again — the record that already existed came back.
    expect(answer, 'the repeated opt-in must not create another authorization').toContain(
      '"created":false',
    )

    // The same agenda opens: one consent, one beneficiary, never two.
    await expect(page).toHaveURL(new RegExp(`/agenda\\?beneficiaryId=${BENEFICIARY}`))
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toBeVisible()
    await expect(page.getByText('PAR-201')).toBeVisible()
  })
})