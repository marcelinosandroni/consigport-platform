import { expect, test } from './support/test'

import { HAPPY_AGREEMENT, HAPPY_BENEFICIARY, REVIEW_CTA } from './support/journey.ts'

/**
 * The three languages.
 *
 * The choice is the reader's, and it has two halves: the interface changes at
 * once, and the cookie asks the server to render the page again — the Server
 * Components only speak the language the server resolved. The same choice
 * travels to the API in the `Accept-Language`, so the reason a server gives
 * for refusing something arrives in the language the reader picked.
 */

test.describe('Os idiomas da interface', () => {
  test('troca para inglês pelo seletor e sobrevive ao recarregamento', async ({ page }) => {
    await page.goto('/')

    // The default of the platform is Portuguese.
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
    await expect(
      page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Minhas operações' }),
    ).toBeVisible()

    await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en')

    // The client changes at once: the shell speaks the new language without a
    // request, and the choice is persisted for the next one.
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'My operations' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Skip to content', exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.cookie)).toContain('consigport-locale=en')

    // The cookie asks the server to render again: the page that comes back is
    // the English one, not the default.
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'My operations' }),
    ).toBeVisible()
  })

  test('o espanhol percorre o fluxo e a API responde no mesmo idioma', async ({ page }) => {
    await page.goto('/autorizacao')
    await page.getByRole('combobox', { name: 'Idioma' }).selectOption('es')

    // The consent, in Spanish, from the labels to the answer.
    await page.getByLabel('Beneficiario').fill(HAPPY_BENEFICIARY)
    await page.getByLabel('Convenio').fill(HAPPY_AGREEMENT)
    // O opt-in é explícito em qualquer idioma: sem ele o botão não habilita.
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Autorizar' }).click()

    await expect(page).toHaveURL(new RegExp(`/agenda\\?beneficiaryId=${HAPPY_BENEFICIARY}`))
    await expect(page.getByRole('region', { name: 'Cuotas del beneficiario' })).toBeVisible()

    // The refusal of the API arrives in the language chosen: the catalog names
    // the stable code, and the message of the server — the one the API wrote
    // after reading the `Accept-Language` — comes as the detail.
    await page.goto(
      `/portabilidade?beneficiaryId=${HAPPY_BENEFICIARY}&agreementId=${HAPPY_AGREEMENT}&installments=PAR-001,PAR-UNKNOWN`,
    )
    await page.locator('#bank').fill('001')
    await page.locator('#branch').fill('1234')
    await page.locator('#account').fill('56789-0')
    await page.locator('#assigneeCreditor').fill('ConsigPort')
    // The submission leaves from the simulator's CTA. The current build
    // renders the simulator's own chrome in the platform default (the review
    // step is not localised), so the CTA label is the Portuguese one; the
    // submission itself carries the language the reader chose, and the API —
    // reading the `Accept-Language` — answers in Spanish.
    await page.getByRole('button', { name: REVIEW_CTA, exact: true }).click()

    await expect(page.getByRole('alert')).toContainText('Una de las cuotas no es elegible.')
    await expect(page.getByText('Una o más cuotas no son elegibles.')).toBeVisible()
  })
})