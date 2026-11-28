// @ts-check
import crypto from 'k6/crypto'

/**
 * The idempotency key of a submission.
 *
 * The API asks for a UUID in the `Idempotency-Key` header (BR-07): the same
 * key with the same payload replays the operation instead of creating another
 * one. Every attempt of the performance tests is a new attempt, so the key is
 * drawn from the random bytes of the runtime and shaped as a version 4 UUID.
 *
 * @returns {string} the key of the attempt
 */
export function idempotencyKey() {
  const bytes = new Uint8Array(crypto.randomBytes(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  let hex = ''
  for (let index = 0; index < bytes.length; index += 1) {
    const value = bytes[index].toString(16)
    hex += value.length === 1 ? `0${value}` : value
  }

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}
