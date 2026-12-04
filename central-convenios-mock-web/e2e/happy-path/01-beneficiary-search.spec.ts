import { expect, test } from '@playwright/test'

import { HAPPY_BENEFICIARY } from '../support/journey.ts'

/**
 * Busca de beneficiário por código / CPF / nome com autocomplete.
 *
 * O input unificado é um combobox: a partir de dois caracteres consulta a
 * Central e lista os resultados em um listbox. Selecionar um resultado
 * encaminha o titular para a autorização do convênio.
 */
test.describe('Busca de beneficiário', () => {
  test('encontra o beneficiário por código com autocomplete e abre a autorização', async ({
    page,
  }) => {
    await page.goto('/busca')
    await expect(page).toHaveURL(/\/busca(\?.*)?$/)

    const input = page.getByRole('combobox', { name: 'Buscar beneficiário' })
    await expect(input).toBeVisible()
    await expect(input).toHaveAttribute('placeholder', 'Código, CPF ou nome')

    await input.fill(HAPPY_BENEFICIARY)

    // O tipoahead abre após o debounce e lista o beneficiário encontrado.
    const results = page.getByRole('listbox', { name: 'Resultados' })
    await expect(results).toBeVisible()
    const option = results.getByRole('option').filter({ hasText: HAPPY_BENEFICIARY })
    await expect(option).toBeVisible()

    // Selecionar o beneficiário encaminha para a autorização do convênio.
    await option.click()
    await expect(page).toHaveURL(/\/autorizacao\?.*beneficiaryId=BEN-001/)
  })

  test('não mostra resultados antes de digitar pelo menos dois caracteres', async ({
    page,
  }) => {
    await page.goto('/busca')

    const input = page.getByRole('combobox', { name: 'Buscar beneficiário' })
    await expect(input).toBeVisible()
    await input.fill('B')

    const results = page.getByRole('listbox', { name: 'Resultados' })
    await expect(results).toBeHidden()
  })
})
