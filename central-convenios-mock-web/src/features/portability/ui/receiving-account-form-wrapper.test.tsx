import { render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { ReceivingAccountFormWrapper } from './receiving-account-form-wrapper.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'
import { server } from '../../../test/mocks/server.ts'

/**
 * The wrapper that hands the receiving-account form to the server render:
 * a client component cannot cross the RSC boundary, so the server draws
 * only the Suspense fallback and the browser hydrates the form itself.
 */

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('ReceivingAccountFormWrapper', () => {
  it('renders the real form of the receiving account', () => {
    render(
      <I18nProvider>
        <ReceivingAccountFormWrapper
          beneficiaryId='BEN-001'
          agreementId='AGR-001'
          installmentIds={['PAR-001', 'PAR-002']}
        />
      </I18nProvider>,
    )

    // The form itself is on the screen, with the selection it was given.
    expect(screen.getByLabelText('Banco')).toBeInTheDocument()
    expect(screen.getByLabelText('Credor')).toHaveValue('ConsigPort')
  })
})