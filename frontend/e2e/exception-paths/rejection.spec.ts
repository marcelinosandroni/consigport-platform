import { expect, test } from '@playwright/test'

import {
  authorize,
  PROTOCOL,
  REJECTED_AGREEMENT,
  REJECTED_BENEFICIARY,
  selectFirstInstallment,
  submitOperation,
} from '../support/journey'

/**
 * A rejeição da operação (BEN-REJ).
 *
 * A operação é criada, a Central responde mais tarde com a rejeição e a
 * tela encerra o fluxo com o badge REJEITADA, o motivo da Central e a
 * mensagem de operação encerrada — nunca um sucesso silencioso.
 */
test.describe('Rejeição de operação (BEN-REJ)', () => {
  test('encerra com o badge REJEITADA, o motivo da Central e a operação encerrada', async ({ page }) => {
    await authorize(page, REJECTED_BENEFICIARY, REJECTED_AGREEMENT)
    await selectFirstInstallment(page)

    const protocol = await submitOperation(page)
    expect(protocol).toMatch(PROTOCOL)

    await page.getByRole('link', { name: 'Acompanhar operação' }).click()
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)

    // O badge de estado terminal e a mensagem de falha da Central.
    await expect(page.getByText('Rejeitada', { exact: true })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Motivo da rejeição')).toBeVisible()
    await expect(page.getByText('Operação encerrada.', { exact: true })).toBeVisible()
  })
})
