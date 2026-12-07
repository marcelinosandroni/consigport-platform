import { describe, expect, it } from 'vitest'

import { catalogs } from './i18n.ts'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locales.ts'

/**
 * One catalog per locale, composed from one module per namespace.
 *
 * The rule this test guards: a feature's keys live in ONE file per locale, and
 * every locale has the same namespaces — a new namespace added to one language
 * and not to the others fails here, not in production.
 */
const NAMESPACES = [
  'common',
  'nav',
  'home',
  'guidedFlow',
  'language',
  'notFound',
  'authorization',
  'agenda',
  'portability',
  'simulator',
  'operations',
  'audit',
  'chat',
  'errors',
  'wake',
  'myOperations',
  'search',
] as const

describe('message namespaces', () => {
  it('declares every namespace in every locale', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const catalog = catalogs[locale]
      for (const namespace of NAMESPACES) {
        expect(catalog, `${locale}/${namespace}`).toHaveProperty(namespace)
      }
    }
  })

  it('keeps pt-BR as the default locale and the fallback catalog', () => {
    expect(DEFAULT_LOCALE).toBe('pt-BR')
    expect(Object.keys(catalogs)).toEqual(['pt-BR', 'en', 'es'])
  })
})