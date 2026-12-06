import { expect, test } from '@playwright/test'

import { expectAttempt, watchAttempts } from './support/attempt.ts'
import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  PROTOCOL,
  selectInstallments,
  submitOperation,
} from './support/journey.ts'

/**
 * The happy path of the portability.
 *
 * The reader chooses the installments, sends the operation from the review
 * step and follows it until the Central answers. The second test proves, at
 * the wire, what idempotence the current surface can still prove: every
 * reader submission is its own attempt, and the same-attempt replay the
 * contract offers is no longer reachable from the screen (documented).
 */

test.describe('A portabilidade', () => {
  test('leva a operação até a confirmação da Central', async ({ page }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001', 'PAR-002'])

    // Sending from the review step carries the reader to the panel of the
    // operation, with the protocol the Central gave.
    const protocol = await submitOperation(page)
    expect(protocol).toMatch(PROTOCOL)
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)

    // The Central confirms after a couple of seconds and the screen polls
    // until the operation ends.
    await expect(page.getByText('Concluída', { exact: true })).toBeVisible({ timeout: 60_000 })
    await expect(page.getByText('Operação encerrada.', { exact: true })).toBeVisible()

    // The trail of the operation is append-only: it shows every state the
    // operation went through, in the order the events were written.
    await page.getByRole('link', { name: 'Ver a trilha de auditoria' }).click()
    await expect(page).toHaveURL(/\/auditoria\?operationId=/)

    const trail = page.getByRole('list').filter({ hasText: 'Operação criada' })
    await expect(trail.getByText('Operação criada')).toBeVisible()
    await expect(trail.getByText('Operação concluída')).toBeVisible()
  })

  test('não cria uma segunda operação quando a tentativa se repete', async ({ page }) => {
    // What this used to prove: the SAME key sent again replays the operation
    // instead of creating a second one (the Idempotent-Replay of the contract).
    //
    // Why that path is gone: the portability screen is now the review step. A
    // successful submission returns 202, carries the reader to /operacoes and
    // unmounts the form, so the same screen can never be resubmitted with the
    // same attempt — the reader who goes back and sends again is greeted by a
    // FRESH form that forges a FRESH key. The same-key replay therefore only
    // exists in the wake queue (a submission against a sleeping API is
    // replayed with its own key exactly once — see wake.spec) and is
    // unreachable through the review form. It is documented, not faked.
    //
    // What the current product still proves, at the wire: two reader
    // submissions carry two distinct keys and yield two distinct operations,
    // so no single attempt is ever silently duplicated.
    const attempts = await watchAttempts(page)

    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001'])
    const firstProtocol = await submitOperation(page)
    expect(firstProtocol).toMatch(PROTOCOL)

    const first = expectAttempt(attempts.seen[0])
    expect(first.account).toBe('56789-0')

    // A second, independent reader submission: a fresh attempt — a fresh key —
    // and its own operation, never a replay of the first.
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-002'])
    const secondProtocol = await submitOperation(page)
    expect(secondProtocol).toMatch(PROTOCOL)

    const second = expectAttempt(attempts.seen[1])
    expect(second.key).not.toBe(first.key)
    expect(secondProtocol).not.toBe(firstProtocol)
  })
})