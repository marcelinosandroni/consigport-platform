import { expect, test } from '@playwright/test'

/**
 * The screens that answer for what does not exist.
 *
 * A URL is a claim: an operation that was never created, a beneficiary the
 * Central does not know, an address that is not a route. Every one of them
 * gets a screen that names the state and offers the way out — never a blank
 * page, never a stack trace.
 */

test.describe('O que não existe', () => {
  test('a operação inexistente tem estado de não encontrada', async ({ page }) => {
    const unknownOperation = crypto.randomUUID()
    await page.goto(`/operacoes?operationId=${unknownOperation}`)

    // The panel names the absence and offers the way back to the beginning.
    await expect(page.getByText('A operação não existe.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Solicitar portabilidade' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toHaveCount(0)
  })

  test('o beneficiário inexistente tem estado de não encontrada', async ({ page }) => {
    await page.goto('/agenda?beneficiaryId=BEN-999')

    await expect(page.getByText('A Central não conhece este beneficiário.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toHaveCount(0)
  })

  test('o endereço que não é rota mostra a página não encontrada', async ({ page }) => {
    await page.goto('/rota-que-nao-existe')

    await expect(page.getByText('Página não encontrada')).toBeVisible()
    await expect(
      page.getByText('O endereço acessado não corresponde a nenhuma rota do ConsigPort.'),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Voltar ao início' })).toBeVisible()
  })
})