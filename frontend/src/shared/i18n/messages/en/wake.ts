/**
 * The wake of the services.
 *
 * The free plan of Render puts the services to sleep: the product embraces
 * the wake instead of hiding it — it warns, it estimates, and it waits with
 * the reader. The keys live here (task 5.6): one owner per namespace.
 */

export const wake = {
  /** The main notice: the screen reader announces it once. */
  waking: 'The services were asleep and are waking up.',
  /** The estimated time, learned from the last measured wakes. */
  wakingEta: 'About {{seconds}} s, learned from the last wakes.',
  /** The estimate without history: the 60 s fallback, said out loud. */
  wakingEtaFallback: 'About {{seconds}} s — the platform is still learning how long the wake takes.',
  /** The name of the progress bar for the screen reader. */
  progress: 'Wake progress',
  /** The persistent failure: the notice steps aside and offers the way out. */
  down: 'The services did not answer.',
  downBody: 'The API did not answer the last attempts. Try again now.',
  retry: 'Try again',
  /** The screen that waits for the data while the services wake. */
  hydrating: 'The data arrives as soon as the services wake up.',
  skeleton: 'Loading',
  /** The replay queue of task 5.5. */
  queued: 'Submission saved: the operation will be resent exactly once when the services wake up.',
  replaying: 'Resending the operation…',
  replayFailed: 'The resend was refused. The operation is back in the form.',
} as const