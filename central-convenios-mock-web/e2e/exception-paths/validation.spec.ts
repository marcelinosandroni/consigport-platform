import { expect, test } from '@playwright/test'

import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectFirstInstallment,
} from '../support/journey'

/**
 * A validação de campos obrigatórios.
 *
 * Um código de beneficiário / CPF inexistente é recusado na autorização, e
 * o envio da portabilidade com campos obrigatórios vazios é recusado antes
 * de chegar à Central, nomeando cada campo a corrigir.
 */
test.describe('Validação de campos obrigatórios', () => {
  test('recusa um beneficiário / código inexistente na autorização', async ({ page }) => {
    await page.goto('/autorizacao')

    await page.getByLabel('Beneficiário').fill('BEN-000')
    await page.getByLabel('Convênio').fill('AGR-001')
    await page.getByRole('button', { name: 'Autorizar' }).click()

    // A Central não conhece o beneficiário: o erro nomeia o campo.
    await expect(page.getByText('Beneficiário inexistente.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Autorizar' })).toBeVisible()
  })

  test('recusa o envio com campos obrigatórios vazios', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectFirstInstallment(page)

    // Nenhum dado da conta é preenchido: os campos obrigatórios estão vazios.
    await page.getByRole('button', { name: 'Enviar operação' }).click()

    // O catálogo nomeia a falha do envio e nenhum protocolo é criado.
    await expect(page.getByRole('alert').first()).toBeVisible()
    await expect(page.getByText('Os dados enviados não passaram na validação.')).toBeVisible()

    // Cada campo obrigatório é marcado como inválido.
    for (const field of ['bank', 'branch', 'account', 'assigneeCreditor']) {
      await expect(page.locator(`#${field}`)).toHaveAttribute('aria-invalid', 'true')
    }

    // Nenhuma operação foi criada: não há status de sucesso na tela.
    await expect(page.getByRole('status')).toHaveCount(0)
  })
})
