import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Root } from './root.tsx'

/**
 * The document root: it owns the <html> element and names the language of
 * the reader, hands the shell the pathname and lets the router choose the
 * screen the URL names. The test proves the whole chain with the real
 * components, exactly as the server render composes them.
 */

describe('Root', () => {
  it('renders the document in the default language and the screen of the URL', () => {
    render(<Root url={new URL('http://localhost/')} />)

    const html = document.querySelector('html')
    expect(html).not.toBeNull()
    expect(html).toHaveAttribute('lang', 'pt-BR')
    expect(
      screen.getByRole('heading', { level: 1 }),
    ).toHaveTextContent('Do consentimento à conclusão, sem papelada.')
  })

  it('names the language the request carries', () => {
    render(<Root url={new URL('http://localhost/')} locale='en' />)

    expect(document.querySelector('html')).toHaveAttribute('lang', 'en')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'From consent to conclusion, without paperwork.',
    )
  })

  it('renders the screen the URL names, not only the home', () => {
    render(<Root url={new URL('http://localhost/operacoes')} />)

    expect(screen.getByText('Informe a operação para acompanhar o status.')).toBeInTheDocument()
  })
})