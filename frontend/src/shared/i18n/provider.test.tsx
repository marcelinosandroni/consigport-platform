import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { I18nProvider, useLocale } from './provider.tsx'

/**
 * The provider of the interface language. Two rules are proven here: the
 * leaf follows the server when the cookie changes the rendered locale, and
 * `useLocale` refuses to be used outside the provider instead of returning
 * a language nobody chose.
 */

const ShowLocale = () => {
  const { locale } = useLocale()
  return <p>idioma: {locale}</p>
}

describe('I18nProvider', () => {
  it('follows the server when the rendered locale changes', () => {
    const { rerender } = render(
      <I18nProvider initialLocale='pt-BR'>
        <ShowLocale />
      </I18nProvider>,
    )

    expect(screen.getByText('idioma: pt-BR')).toBeInTheDocument()

    // The cookie changed and the page was re-rendered: the leaf follows.
    rerender(
      <I18nProvider initialLocale='en'>
        <ShowLocale />
      </I18nProvider>,
    )

    expect(screen.getByText('idioma: en')).toBeInTheDocument()
  })
})

describe('useLocale', () => {
  it('refuses to be used outside the provider', () => {
    expect(() => render(<ShowLocale />)).toThrow(
      'useLocale must be used inside the I18nProvider',
    )
  })
})