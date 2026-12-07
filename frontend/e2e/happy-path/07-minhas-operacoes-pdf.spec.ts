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
 * Minhas operações com comprovante PDF.
 *
 * Após concluir a portabilidade, a operação aparece em "Minhas operações" e
 * o titular baixa o comprovante em PDF (somente disponível no estado
 * terminal).
 */
test.describe('Minhas operações e comprovante PDF', () => {
  test('lista a operação concluída e baixa o comprovante em PDF', async ({
    page,
  }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001', 'PAR-002'])

    const protocol = await submitOperation(page)
    expect(protocol).toMatch(PROTOCOL)

    await expect(page).toHaveURL(/\/operacoes\?.*operationId=/)
    await expect(page.getByText('Concluída', { exact: true })).toBeVisible({
      timeout: 60_000,
    })

    // Minhas operações do beneficiário.
    await page.goto(`/minhas-operacoes?beneficiaryId=${HAPPY_BENEFICIARY}`)
    await expect(page).toHaveURL(
      /\/minhas-operacoes\?.*beneficiaryId=BEN-001/
    )
    await expect(page.getByRole('heading', { name: 'Minhas operações' })).toBeVisible()

    const row = page.getByRole('row').filter({ hasText: protocol })
    await expect(row).toBeVisible()
    await expect(row.getByText('CONCLUÍDA')).toBeVisible()

    // O comprovante só fica disponível no estado terminal.
    const downloadPromise = page.waitForEvent('download')
    await row.getByRole('button', { name: 'Baixar comprovante' }).click()
    const download = await downloadPromise
    await expect(download.suggestedFilename()).toMatch(/^comprovante-.*\.pdf$/)
  })
})
