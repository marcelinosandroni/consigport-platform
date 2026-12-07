import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { LanguageSwitcher } from './language-switcher.tsx'
import { I18nProvider } from './provider.tsx'
import { LOCALE_COOKIE } from './locales.ts'

/**
 * The language switch: a native select that changes the language at once
 * and asks the server — through the cookie — to render the next screen in
 * the same one. A value the platform does not speak is ignored, never
 * half-applied.
 */

afterEach(() => {
  document.cookie = `${LOCALE_COOKIE}=; Max-Age=0`
})

const renderSwitcher = () =>
  render(
    <I18nProvider>
      <LanguageSwitcher />
    </I18nProvider>,
  )

const currentCookie = (): string =>
  document.cookie
    .split('; ')
    .find((part) => part.startsWith(`${LOCALE_COOKIE}=`)) ?? ''

describe('LanguageSwitcher', () => {
  it('offers every supported language and shows the current one', () => {
    renderSwitcher()

    const select = screen.getByRole('combobox') as HTMLSelectElement
    expect(select.value).toBe('pt-BR')
    expect([...select.options].map((option) => option.value)).toEqual(['pt-BR', 'en', 'es'])
  })

  it('changes the language and persists the choice in the cookie', () => {
    renderSwitcher()

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'en' } })

    // The cookie is what the server reads on the next request.
    expect(currentCookie()).toContain(`${LOCALE_COOKIE}=en`)
    // The switch now shows the chosen language.
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('en')
  })

  it('ignores a language the platform does not speak', () => {
    renderSwitcher()

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'fr' } })

    expect(currentCookie()).toBe('')
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('pt-BR')
  })
})