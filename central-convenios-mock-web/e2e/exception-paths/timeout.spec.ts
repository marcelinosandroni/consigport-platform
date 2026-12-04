import { expect, test } from '@playwright/test'

import {
  authorize,
  selectFirstInstallment,
  TIMEOUT_AGREEMENT,
  TIMEOUT_BENEFICIARY,
} from '../support/journey'

/**
 * O timeout da Central (BEN-TIMEOUT).
 *
 * A Central não responde a tempo. O envio não é aceito como sucesso e a
 * tela comunica a indisponibilidade / serviço acordando, mantendo o leitor
 * informado — nunca encerra a operação como um sucesso falso por silêncio.
 */
test.describe('Timeout da Central (BEN-TIMEOUT)', () => {
  test('não confirma a operação e comunica a Central indisponível', async ({ page }) => {
    await authorize(page, TIMEOUT_BENEFICIARY, TIMEOUT_AGREEMENT)
    await selectFirstInstallment(page)

    // Preenche a conta de recebimento e dispara o envio.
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
    await page.getByRole('button', { name: 'Enviar operação' }).click()
    const answer = await answered

    // O silêncio da Central não é um sucesso: o envio não traz 'Operação
    // criada' e a tela comunica a indisponibilidade / serviço acordando.
    expect(await answer.text()).not.toContain('Operação criada')
    await expect(page.getByText('Operação criada')).toHaveCount(0)
    await expect(
      page.getByRole('status').filter({ hasText: /acordando|indisponível|Central/ })
    ).toBeVisible({ timeout: 60_000 })
  })
})
