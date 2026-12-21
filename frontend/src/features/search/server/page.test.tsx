import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SearchPage } from './page.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { QueryProvider } from '../../../shared/api/query-provider.tsx'

/**
 * The landing of the journey without login: the beneficiary search. The
 * page names the screen and hands the floor to the search island.
 */

describe('SearchPage', () => {
  it('renders the search of the beneficiary', () => {
    render(
      <I18nProvider>
        <QueryProvider>
          <SearchPage t={(key) => key} />
        </QueryProvider>
      </I18nProvider>,
    )

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByLabelText('Buscar beneficiário')).toBeInTheDocument()
  })
})