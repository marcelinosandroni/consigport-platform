import { expect, test } from '@playwright/test'

import { changeContentKeepingAttempt, expectAttempt, watchAttempts } from '../support/attempt'
import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectFirstInstallment,
} from '../support/journey'

/**
 * O conflito de idempotência.
 *
 * A mesma chave de idempotência com outro conteúdo deve ser recusada com
 * `409 IDEMPOTENCY_CONFLICT`, sem criar uma segunda operação e sem ficar
 * em silêncio.
 */
test.describe('O conflito de idempotência', () => {
  test('recusa a mesma chave enviada com outro conteúdo', async ({ page }) => {
    const attempts = await watchAttempts(page)

    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectFirstInstallment(page)

    // A primeira tentativa cria a operação e registra sua chave.
    await page.getByLabel('Banco').fill('001')
    await page.getByLabel('Agência').fill('1234')
    await page.getByLabel('Conta').fill('56789-0')
    await page.getByLabel('Credor').fill('ConsigPort')
    await page.getByRole('button', { name: 'Enviar operação' }).click()
    await expect(page.getByRole('status')).toContainText('Operação criada')

    const first = expectAttempt(attempts.seen[0])
    expect(first.account).toBe('56789-0')

    // A mesma chave, outro conteúdo: a API deve recusar, não criar.
    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().includes('/portabilidade_.rsc') &&
        response.status() !== 0,
    )
    await changeContentKeepingAttempt(page, 'account', '99999-9')
    await page.getByRole('button', { name: 'Enviar operação' }).click()
    const answer = await answered
    // A resposta da ação carrega o código estável do contrato.
    expect(await answer.text()).toContain('IDEMPOTENCY_CONFLICT')

    // A tela nomeia a recusa com o catálogo da interface, e a conta que foi
    // enviada não se torna uma segunda operação.
    await expect(page.getByRole('alert')).toContainText('Esta operação já foi enviada com outro conteúdo.')
    await expect(page.getByText('Envio recusado')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)

    // O que o navegador enviou é a prova: a mesma chave que a primeira
    // tentativa registrou, com outro conteúdo — exatamente o que o contrato
    // recusa.
    const second = expectAttempt(attempts.seen[1])
    expect(second.key).toBe(first.key)
    expect(second.account).toBe('99999-9')
  })
})
