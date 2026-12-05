import { catalogs } from './i18n.ts'
import { DEFAULT_LOCALE, type SupportedLocale } from './locales.ts'

/**
 * The translator of the server components.
 *
 * The pages are Server Components: they cannot read the React context of the
 * browser, so they translate with the locale the server already resolved from
 * the cookie. The lookup is a plain walk of the catalog — no async, no
 * instance, no surprise.
 */

const lookup = (catalog: Record<string, unknown>, key: string): string | undefined => {
  const segments = key.split('.')

  // The catalogs mix two shapes and the translator must read both: most
  // namespaces nest their keys (`errors.IDEMPOTENCY_CONFLICT`,
  // `chat.statusLabel.pending`), while `search` keeps the dot inside the key
  // (`'landing.cta'` inside the `search` object). The walk therefore tries the
  // fully nested path first — the deepest split wins — and then the same path
  // with the tail read as one flat key, so `search.landing.cta` resolves in
  // every locale instead of rendering the raw key on the screen.
  for (let split = segments.length; split > 0; split -= 1) {
    let node: unknown = catalog

    for (const segment of segments.slice(0, split)) {
      if (typeof node !== 'object' || node === null || Array.isArray(node)) {
        node = undefined
        break
      }
      node = (node as Record<string, unknown>)[segment]
    }

    if (node === undefined) {
      continue
    }

    if (split === segments.length) {
      if (typeof node === 'string') {
        return node
      }
      continue
    }

    const tail = segments.slice(split).join('.')
    const flat =
      typeof node === 'object' && !Array.isArray(node)
        ? (node as Record<string, unknown>)[tail]
        : undefined

    if (typeof flat === 'string') {
      return flat
    }
  }

  return undefined
}

/**
 * Translates a key for a locale.
 *
 * The fallback is pt-BR — the default of the platform — and the key itself
 * when even the fallback does not know it, so a missing translation shows up
 * in the screen instead of rendering an empty hole. The caller may offer a
 * last resort: the message that came with the error, already localized by the
 * backend.
 */
export const translate = (locale: SupportedLocale, key: string, fallback?: string): string =>
  lookup(catalogs[locale], key) ?? lookup(catalogs[DEFAULT_LOCALE], key) ?? fallback ?? key

export type Translator = (key: string, fallback?: string) => string

/** Binds a locale to the translator, the shape the pages receive. */
export const createTranslator = (locale: SupportedLocale): Translator =>
  (key, fallback) => translate(locale, key, fallback)
