import { expect, test } from '@playwright/test'

import { changeContentKeepingAttempt, expectAttempt, watchAttempts } from './support/attempt.ts'
import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectInstallments,
} from './support/journey.ts'

/**
 * The conflict of idempotency.
 *
 * The API identifies an attempt by its key: the same key with the same
 * content replays the operation, and the same key with another content is
 * refused with `409 IDEMPOTENCY_CONFLICT`. The screen has to say what
 * happened instead of creating a second operation or staying silent.
 */

test.describe('O conflito de idempotência', () => {
  test('recusa a mesma chave enviada com outro conteúdo', async ({ page }) => {
    const attempts = await watchAttempts(page)

    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001'])

    // The first attempt creates the operation and registers its key.
    await page.getByLabel('Banco').fill('001')
    await page.getByLabel('Agência').fill('1234')
    await page.getByLabel('Conta').fill('56789-0')
    await page.getByLabel('Credor').fill('ConsigPort')
    await page.getByRole('button', { name: 'Enviar operação' }).click()
    await expect(page.getByRole('status')).toContainText('Operação criada')

    const first = expectAttempt(attempts.seen[0])
    expect(first.account).toBe('56789-0')

    // The same key, another content: the API must refuse, not create.
    const answered = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        response.url().includes('/portabilidade_.rsc') &&
        response.status() !== 0,
    )
    await changeContentKeepingAttempt(page, 'account', '99999-9')
    await page.getByRole('button', { name: 'Enviar operação' }).click()
    const answer = await answered
    // The answer of the action carries the stable code of the contract.
    expect(await answer.text()).toContain('IDEMPOTENCY_CONFLICT')

    // The screen names the refusal with the catalog of the interface, and the
    // account that was sent does not become a second operation.
    await expect(page.getByRole('alert')).toContainText('Esta operação já foi enviada com outro conteúdo.')
    await expect(page.getByText('Envio recusado')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)

    // What the browser sent is the proof: the very same key the first attempt
    // registered, with another content — exactly what the contract refuses.
    const second = expectAttempt(attempts.seen[1])
    expect(second.key).toBe(first.key)
    expect(second.account).toBe('99999-9')
  })
})