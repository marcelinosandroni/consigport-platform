import { expect, test } from '@playwright/test'

import { expectAttempt, watchAttempts } from './support/attempt.ts'
import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectInstallments,
  submitOperation,
} from './support/journey.ts'

/**
 * The conflict of idempotency.
 *
 * The API identifies an attempt by its key: the same key with the same
 * content replays the operation, and the same key with another content is
 * refused with `409 IDEMPOTENCY_CONFLICT`. The screen has to say what
 * happened instead of creating a second operation or staying silent.
 */

/** The contract shape of an `Idempotency-Key`, in the UUID version the API takes. */
const UUID_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

test.describe('O conflito de idempotência', () => {
  test('cada tentativa nova carrega uma chave nova; o 409 é inalcançável pela UI', async ({ page }) => {
    // Why the `409 IDEMPOTENCY_CONFLICT` UI path is unreachable — documented,
    // not deleted and not faked. The `409` needs the SAME key sent again with
    // DIFFERENT content. The portability screen is now the review step: a
    // successful submission returns `202`, carries the reader to `/operacoes`
    // and unmounts the form, so a second submission from the UI is greeted by
    // a FRESH form that forges a FRESH key (`createIdempotencyKey`), never the
    // one the first attempt wrote. A `409` therefore cannot be produced
    // through this screen: only a hand-crafted request replaying another
    // attempt's key with mutated content could, and that is outside what the
    // interface offers. (The wake queue replays a submission with its OWN key
    // and identical content — the replay case, not the conflict — see
    // wake.spec.)
    //
    // What the current product still proves, at the wire: every reader
    // submission carries a contract UUID key (the wire-level key the API
    // requires), and two reader submissions carry two DIFFERENT keys (the
    // new-key behaviour) — exactly the reason the `409` cannot arise.
    const attempts = await watchAttempts(page)

    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001'])
    const firstProtocol = await submitOperation(page)
    expect(firstProtocol).toMatch(/^PRT-\d{8}-\d{4}$/)
    await expect(page).toHaveURL(/\/operacoes\?operationId=/)

    const first = expectAttempt(attempts.seen[0])
    expect(first.key, 'every attempt carries a contract UUID key').toMatch(UUID_KEY)
    expect(first.account).toBe('56789-0')

    // A second, independent reader submission is a fresh attempt: a fresh key,
    // its own operation. The key the contract guards is never reused here.
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-002'])
    await submitOperation(page)

    const second = expectAttempt(attempts.seen[1])
    expect(second.key, 'a fresh form forges a fresh key').toMatch(UUID_KEY)
    expect(second.key).not.toBe(first.key)
  })
})