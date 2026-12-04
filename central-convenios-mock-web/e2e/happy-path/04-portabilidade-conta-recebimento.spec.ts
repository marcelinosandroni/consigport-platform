import { expect, test } from '@playwright/test'

import {
  PROTOCOL,
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectInstallments,
  submitOperation,
} from '../support/journey.ts'

/**
 * Solicitação de portabilidade com conta de recebimento.
 *
 * O titular informa banco, agência, conta e credor, envia a operação e a
 * Central confirma de forma assíncrona até o estado terminal.
 */
test.describe('Solicitação de portabilidade com conta de recebimento', () => {
  test('envia a operação, gera protocolo e chega ao estado terminal', async ({
    page,
  }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001', 'PAR-002'])

    const protocol = await submitOperation(page)
    expect(protocol).toMatch(PROTOCOL)

    // Confirmação imediata da criação da operação.
    await expect(page.getByText('Operação criada')).toBeVisible()

    // Acompanhamento da operação até o estado terminal.
    await expect(page).toHaveURL(/\/operacoes\?.*operationId=/)
    await expect(page.getByText('Concluída', { exact: true })).toBeVisible({
      timeout: 60_000,
    })
    await expect(page.getByText('Operação encerrada.', { exact: true })).toBeVisible()

    // Trilha imutável da operação.
    await page.getByRole('link', { name: 'Ver a trilha de auditoria' }).click()
    await expect(page).toHaveURL(/\/auditoria\?.*operationId=/)
    const trail = page.getByRole('list').filter({ hasText: 'Operação criada' })
    await expect(trail.getByText('Operação criada')).toBeVisible()
    await expect(trail.getByText('Operação concluída')).toBeVisible()
  })
})
