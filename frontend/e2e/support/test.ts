import { test as base, expect } from '@playwright/test'

/**
 * The `test` of the suite: every `page.goto` waits for hydration.
 *
 * `goto` resolves on `load`, which is the server HTML — not the interface.
 * Filling a field in that window changes the DOM without React seeing it and
 * the screen stays mute: the test then fails on a bug nobody can reproduce by
 * hand. Waiting for `html[data-hydrated]` (set by the client entry after the
 * listeners are attached) makes the click happen on the interface, always.
 *
 * The specs import `test` and `expect` from here instead of `@playwright/test`.
 */
export const test = base.extend({
  // O nome `use` do fixture do Playwright confunde a regra de hooks do ESLint;
  // o parâmetro é livre, então aqui ele se chama `provide`.
  page: async ({ page }, provide) => {
    const original = page.goto.bind(page)
    page.goto = (async (
      url: string,
      options?: Parameters<typeof original>[1] & { hydrated?: boolean },
    ) => {
      // `hydrated: false` é para quem mede a casca, não a interface: espere a
      // hidratação por padrão, e abra mão dela só quando o tempo for a asserção.
      const { hydrated = true, ...rest } = options ?? {}
      const response = await original(url, rest)
      if (hydrated) {
        await page.waitForSelector('html[data-hydrated="true"]', {
          state: 'attached',
        })
      }
      return response
    }) as typeof page.goto
    await provide(page)
  },
})

export { expect }
export type {
  Page,
  Response,
  Locator,
  BrowserContext,
  Request,
  APIRequestContext,
} from '@playwright/test'
