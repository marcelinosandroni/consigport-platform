import { expect, test } from '@playwright/test'

import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectInstallments,
} from './support/journey.ts'

/**
 * The data that never reaches the API.
 *
 * The action validates the submission with the same rules the contract
 * declares: an account that is empty after the trim and a selection without
 * installments are refused before a single byte leaves the browser. The
 * screen names every field the reader has to fix — the refusal is guidance,
 * not a wall.
 */

test.describe('A validação do envio', () => {
  test('recusa a conta vazia e nomeia os campos a corrigir', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001'])

    // Whitespace passes the browser's `required` and fails the rules of the
    // contract: the trim is the rule, and the trim happens on the server.
    await page.getByLabel('Banco').fill(' ')
    await page.getByLabel('Agência').fill(' ')
    await page.getByLabel('Conta').fill(' ')
    await page.getByLabel('Credor').fill(' ')
    await page.getByRole('button', { name: 'Enviar operação' }).click()

    // Every field is marked invalid, with its own message.
    for (const field of ['bank', 'branch', 'account', 'assigneeCreditor']) {
      await expect(page.locator(`#${field}`)).toHaveAttribute('aria-invalid', 'true')
    }
    await expect(page.locator('#account-error')).toBeVisible()
    await expect(page.locator('#account-error')).toHaveAttribute('role', 'alert')

    // The catalog names the failure of the whole submission, and no operation
    // is created.
    await expect(page.getByRole('alert').first()).toBeVisible()
    await expect(page.getByText('Os dados enviados não passaram na validação.')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('não oferece o envio sem parcela selecionada', async ({ page }) => {
    // The portability screen without a selection says what is missing and
    // offers the way back — there is no operation to send.
    await page.goto('/portabilidade')

    await expect(page.getByText('Nenhuma parcela selecionada. Escolha as parcelas na agenda.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Escolher parcelas' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enviar operação' })).toHaveCount(0)
  })
})