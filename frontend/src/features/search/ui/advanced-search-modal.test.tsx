import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AdvancedSearchModal } from './advanced-search-modal.tsx'
import { I18nProvider } from '../../../shared/i18n/provider.tsx'

/**
 * The advanced search: code, CPF, name, plus the authorization filter. The
 * modal is a controlled form — it renders the values it was given and hands
 * every edit back — and it stays out of the way entirely while it is closed.
 */

const values = { code: '', cpf: '', name: '', activeAuthorizationOnly: false }

const renderModal = (
  props: Partial<Parameters<typeof AdvancedSearchModal>[0]> = {},
) => {
  const onChange = vi.fn()
  const onSubmit = vi.fn()
  const onClose = vi.fn()
  render(
    <I18nProvider>
      <AdvancedSearchModal
        open
        values={values}
        onChange={onChange}
        onSubmit={onSubmit}
        onClose={onClose}
        submitting={false}
        {...props}
      />
    </I18nProvider>,
  )
  return { onChange, onSubmit, onClose }
}

describe('AdvancedSearchModal', () => {
  it('renders nothing while it is closed', () => {
    const { container } = render(
      <I18nProvider>
        <AdvancedSearchModal
          open={false}
          values={values}
          onChange={() => {}}
          onSubmit={() => {}}
          onClose={() => {}}
          submitting={false}
        />
      </I18nProvider>,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('hands every edited field back', () => {
    const { onChange } = renderModal()

    fireEvent.change(screen.getByLabelText('Código do beneficiário'), {
      target: { value: 'BEN-001' },
    })
    expect(onChange).toHaveBeenCalledWith({ ...values, code: 'BEN-001' })

    fireEvent.change(screen.getByLabelText('CPF'), { target: { value: '123' } })
    expect(onChange).toHaveBeenCalledWith({ ...values, cpf: '123' })

    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ana' } })
    expect(onChange).toHaveBeenCalledWith({ ...values, name: 'Ana' })

    fireEvent.click(screen.getByLabelText('Apenas com autorização ativa'))
    expect(onChange).toHaveBeenCalledWith({ ...values, activeAuthorizationOnly: true })
  })

  it('submits the values it was given', () => {
    const { onSubmit } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Pesquisar' }))

    expect(onSubmit).toHaveBeenCalledWith(values)
  })

  it('closes on the cancel button and on a click outside', () => {
    const { onClose } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('dialog').previousElementSibling as Element)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})