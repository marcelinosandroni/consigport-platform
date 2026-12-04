import { expect, test } from '@playwright/test'

import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectInstallments,
} from '../support/journey.ts'

/**
 * Agenda de descontos com seleção de parcelas.
 *
 * Após o opt-in, a agenda lista as parcelas elegíveis do convênio. O titular
 * escolhe as parcelas e segue para a tela de portabilidade.
 */
test.describe('Agenda de descontos e seleção de parcelas', () => {
  test('lista parcelas elegíveis e segue para a portabilidade', async ({
    page,
  }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    const agenda = page.getByRole('region', { name: 'Parcelas do beneficiário' })
    await expect(agenda).toBeVisible()

    // As três parcelas elegíveis do BEN-001 estão na agenda.
    await expect(agenda.getByText('PAR-001')).toBeVisible()
    await expect(agenda.getByText('PAR-002')).toBeVisible()
    await expect(agenda.getByText('PAR-003')).toBeVisible()

    // Cada parcela tem um checkbox de seleção.
    await expect(
      page.getByLabel('Selecionar a parcela PAR-001')
    ).toBeVisible()
    await expect(
      page.getByLabel('Selecionar a parcela PAR-002')
    ).toBeVisible()

    await selectInstallments(page, ['PAR-001', 'PAR-002'])

    // A seleção encaminha para a tela de conta de recebimento.
    await expect(page).toHaveURL(/\/portabilidade\?/)
    await expect(page.getByLabel('Banco')).toBeVisible()
    await expect(page.getByLabel('Agência')).toBeVisible()
    await expect(page.getByLabel('Conta')).toBeVisible()
    await expect(page.getByLabel('Credor')).toBeVisible()
  })
})
