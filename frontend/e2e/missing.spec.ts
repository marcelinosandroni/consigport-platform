import { expect, test } from './support/test'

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

  test('a navegação do shell leva às telas da jornada', async ({ page }) => {
    await page.goto('/')

    // A navegação é a da jornada — BUSCAR · MINHAS OPERAÇÕES — e cada destino
    // abre a tela que nomeia.
    const nav = page.getByRole('navigation', { name: 'Navegação principal' })

    await nav.getByRole('link', { name: 'Buscar' }).click()
    await expect(page).toHaveURL('/busca')

    await nav.getByRole('link', { name: 'Minhas operações' }).click()
    await expect(page).toHaveURL('/minhas-operacoes')

    // E a tela que recebe uma URL sem o que precisa não fica muda: diz o que
    // falta e oferece a saída.
    await page.goto('/operacoes')
    await expect(page.getByText('Informe a operação para acompanhar o status.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Solicitar portabilidade' })).toBeVisible()
  })
})
