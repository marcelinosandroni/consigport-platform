import { expect, test } from '@playwright/test'

import {
  authorize,
  MARGIN_AGREEMENT,
  MARGIN_BENEFICIARY,
  PROTOCOL,
  selectFirstInstallment,
  submitOperation,
} from '../support/journey'

/**
 * A rejeição por margem insuficiente (BEN-MARGIN).
 *
 * A Central recusa a operação porque a margem do beneficiário é insuficiente.
 * A tela mostra o badge REJEITADA, o motivo da margem e a operação encerrada.
 */
test.describe('Rejeição por margem insuficiente (BEN-MARGIN)', () => {
  test('encerra com o badge REJEITADA e o motivo de margem insuficiente', async ({ page }) => {
    await authorize(page, MARGIN_BENEFICIARY, MARGIN_AGREEMENT)
    await selectFirstInstallment(page)

    const protocol = await submitOperation(page)
    expect(protocol).toMatch(PROTOCOL)

    await expect(page).toHaveURL(/\/operacoes\?operationId=/)

    await expect(page.getByText('Rejeitada', { exact: true })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Motivo da rejeição')).toBeVisible()
    await expect(page.getByText('MARGIN_INSUFFICIENT', { exact: true })).toBeVisible()
    await expect(page.getByText('Operação encerrada.', { exact: true })).toBeVisible()
  })
})
