import { expect, test } from '@playwright/test'

/**
 * The screens that name what the address did not carry.
 *
 * The navigation of the shell points at the agenda, the operations and the
 * audit without saying which beneficiary or which operation: the reader
 * arrives, the screen says what is missing and offers the way out. A URL is
 * a claim, and a screen that stays silent about a missing parameter is a
 * screen the reader cannot use.
 */

test.describe('As telas que pedem o que falta', () => {
  test('a agenda sem beneficiário pede o consentimento', async ({ page }) => {
    await page.goto('/agenda')

    await expect(page.getByText('Informe o beneficiário para ver a agenda.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Autorizar convênio' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toHaveCount(0)
  })

  test('a operação sem identificador pede a operação', async ({ page }) => {
    await page.goto('/operacoes')

    await expect(page.getByText('Informe a operação para acompanhar o status.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Solicitar portabilidade' })).toBeVisible()
  })

  test('a auditoria sem operação pede a operação', async ({ page }) => {
    await page.goto('/auditoria')

    await expect(page.getByText('Informe a operação para ver a trilha de auditoria.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Solicitar portabilidade' })).toBeVisible()
  })

  test('a navegação leva a essas telas sem sair do aplicativo', async ({ page }) => {
    await page.goto('/')

    // The links of the shell are part of the journey: each one opens the
    // screen it names, and the screen says what it needs.
    await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Agenda' }).click()
    await expect(page).toHaveURL('/agenda')
    await expect(page.getByText('Informe o beneficiário para ver a agenda.')).toBeVisible()

    await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Auditoria' }).click()
    await expect(page).toHaveURL('/auditoria')
    await expect(page.getByText('Informe a operação para ver a trilha de auditoria.')).toBeVisible()
  })
})