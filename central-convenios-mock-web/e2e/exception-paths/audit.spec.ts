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
 * A operação rejeitada na auditoria (trilha de eventos).
 *
 * Quando a Central rejeita a operação, o painel de operações encerra com o
 * badge REJEITADA e a trilha de auditoria registra, de forma imutável, o
 * evento de rejeição e a transição de status — nunca sobrescrito.
 */
test.describe('Operação rejeitada na auditoria', () => {
  test('registra a rejeição e a transição de status na trilha de eventos', async ({ page }) => {
    await authorize(page, REJECTED_BENEFICIARY, REJECTED_AGREEMENT)
    await selectFirstInstallment(page)

    const protocol = await submitOperation(page)
    expect(protocol).toMatch(PROTOCOL)

    await page.getByRole('link', { name: 'Acompanhar operação' }).click()
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)
    await expect(page.getByText('Rejeitada', { exact: true })).toBeVisible({ timeout: 60_000 })

    // Abre a trilha de auditoria da operação.
    await page.getByRole('link', { name: 'Ver a trilha de auditoria' }).click()
    await expect(page).toHaveURL(/\/auditoria\?operationId=/)

    // A trilha é exibida e carrega o evento de rejeição da Central.
    const eventCount = await page.getByRole('listitem').count()
    expect(eventCount).toBeGreaterThan(0)
    await expect(
      page.getByRole('listitem').filter({ hasText: /rejeit|margem insuficiente|MARGIN_INSUFFICIENT|Rejeitada/ })
    ).toBeVisible({ timeout: 30_000 })
  })
})
