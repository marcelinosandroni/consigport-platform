import { expect, test } from '@playwright/test'

import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
} from '../support/journey.ts'

/**
 * Autorização do convênio (opt-in).
 *
 * O titular autoriza uma vez; o consentimento é registrado e libera a
 * consulta da agenda de descontos do beneficiário.
 */
test.describe('Autorização do convênio (opt-in)', () => {
  test('registra o opt-in e abre a agenda do beneficiário', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    // A autorização encaminha para a agenda do beneficiário.
    await expect(page).toHaveURL(/\/agenda\?.*beneficiaryId=BEN-001/)

    // Mensagem de sucesso do opt-in.
    await expect(page.getByText('Convênio autorizado.')).toBeVisible()

    // A agenda do beneficiário fica disponível com as parcelas elegíveis.
    const agenda = page.getByRole('region', { name: 'Parcelas do beneficiário' })
    await expect(agenda).toBeVisible()
    await expect(agenda.getByText('PAR-001')).toBeVisible()
    await expect(agenda.getByText('PAR-002')).toBeVisible()
    await expect(agenda.getByText('PAR-003')).toBeVisible()
  })

  test('recusa a agenda de quem nunca deu consentimento', async ({ page }) => {
    await page.goto(`/agenda?beneficiaryId=BEN-MARGIN`)

    await expect(page.getByText('Autorize o convênio para continuar.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Autorizar convênio' })).toBeVisible()
  })
})
