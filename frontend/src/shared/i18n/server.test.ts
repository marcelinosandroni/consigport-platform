import { describe, expect, it } from 'vitest'

import { createTranslator, translate } from './server.ts'

describe('translate', () => {
  it('translates a key for each supported locale', () => {
    expect(translate('pt-BR', 'nav.home')).toBe('Início')
    expect(translate('en', 'nav.home')).toBe('Home')
    expect(translate('es', 'nav.home')).toBe('Inicio')
  })

  it('reads a nested key', () => {
    expect(translate('pt-BR', 'errors.IDEMPOTENCY_CONFLICT')).toBe(
      'Esta operação já foi enviada com outro conteúdo.',
    )
  })

  it('returns the key when it is unknown everywhere', () => {
    expect(translate('pt-BR', 'does.not.exist')).toBe('does.not.exist')
  })

  it('returns the key when it names a namespace, not a message', () => {
    // `nav` is an object of keys, not a string: the walk stops and the key
    // itself comes back instead of rendering an empty hole.
    expect(translate('pt-BR', 'nav')).toBe('nav')
  })

  it('reads the flat key the search namespace keeps with the dot inside', () => {
    // `search` keeps `'landing.cta'` as one flat key: the deepest nested
    // split misses, and the tail read as one flat key resolves.
    expect(translate('pt-BR', 'search.landing.cta')).not.toBe('search.landing.cta')
  })

  it('gives up on a key that dives into a string', () => {
    // `agenda.statusOpen` is a string: there is nothing under it to read.
    expect(translate('pt-BR', 'agenda.statusOpen.deeper')).toBe('agenda.statusOpen.deeper')
  })
})

describe('createTranslator', () => {
  it('binds the locale to the translator', () => {
    const t = createTranslator('es')
    expect(t('common.retry')).toBe('Intentar de nuevo')
  })
})
