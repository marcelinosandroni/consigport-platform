import { expect, type Page } from '@playwright/test'

/**
 * The attempt of the submission, seen from the wire.
 *
 * The API identifies an attempt by its key: the same key with the same
 * content replays the operation, and the same key with another content is the
 * `409` the contract forbids. Nothing in the interface offers that case —
 * a new payload is a new key by design — so the test reproduces it the way a
 * racing double-submit would: the key stays the one the first attempt wrote,
 * while the content the form carries changes under it.
 *
 * Everything here drives the real interface against the real API: the only
 * thing observed is the request the browser already sends. The `409` comes
 * from the stack, not from a stub.
 */

/** The portability action: the mutation the browser sends to the server. */
const PORTABILITY_ACTION = /\/portabilidade_\.rsc/

/** The shape of a UUID, in the version the API accepts. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** One submission of the portability form, as the browser sent it. */
export type SentAttempt = {
  /** The `Idempotency-Key` of the attempt. */
  readonly key: string
  /** The receiving account of the submission. */
  readonly account: string
}

/**
 * Reads a field of the `multipart/form-data` body of the action.
 *
 * React prefixes the names of the fields with the id of the action
 * (`_1_idempotencyKey`): the prefix is the protocol's, the name is ours.
 */
const fieldOf = (body: string, name: string): string =>
  new RegExp(`name="[^"]*${name}"\\r?\\n\\r?\\n([^\\r\\n]+)`).exec(body)?.[1] ?? ''

/**
 * Watches every submission of the portability form.
 *
 * The recorder only observes: it forwards every request untouched. The spec
 * then reads what was actually sent — the key of the attempt and the content
 * that travelled with it — instead of trusting the screen.
 *
 * @param page the page of the test
 */
export async function watchAttempts(page: Page): Promise<{ seen: SentAttempt[] }> {
  const seen: SentAttempt[] = []

  await page.route(PORTABILITY_ACTION, async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const body = request.postData() ?? ''
      seen.push({ key: fieldOf(body, 'idempotencyKey'), account: fieldOf(body, 'account') })
    }
    await route.continue()
  })

  return { seen }
}

/** Asserts that an attempt was sent with the shape the contract promises. */
export function expectAttempt(attempt: SentAttempt | undefined): SentAttempt {
  expect(attempt, 'the submission must have reached the action').toBeDefined()
  expect(attempt?.key, 'every attempt carries an idempotency key').toMatch(UUID)
  return attempt as SentAttempt
}

/**
 * Changes the content of the form without changing the attempt.
 *
 * The field is written in the DOM only: React keeps the state that named the
 * fingerprint, so the submit handler reuses the key it already holds, and the
 * `FormData` of the submission carries the new content. The key travels with
 * another payload — the `409 IDEMPOTENCY_CONFLICT` of the contract.
 *
 * @param page the page of the test
 * @param fieldId the id of the field whose content changes
 * @param value the new content of the field
 */
export async function changeContentKeepingAttempt(
  page: Page,
  fieldId: string,
  value: string,
): Promise<void> {
  await page.locator(`#${fieldId}`).evaluate((element, next) => {
    // The cast is the contract of the field: the control is a text input,
    // and `FormData` reads the property, not the attribute.
    ;(element as HTMLInputElement).value = next
  }, value)
}