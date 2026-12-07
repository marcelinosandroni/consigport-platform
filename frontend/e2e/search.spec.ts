import { expect, test } from '@playwright/test'

/**
 * The search of the beneficiary: the door without login.
 *
 * The contract publishes `GET /api/v1/beneficiaries` — the typeahead of the
 * search screen is its reader. The home sends the reader here, the screen
 * lists who matches the fragment, the empty answer is named instead of
 * hiding, the advanced filters reach the API exactly as the contract
 * declares them, and the choice carries the reader to the consent with the
 * beneficiary already named — by mouse and by keyboard alike.
 */

test.describe('A busca de beneficiário', () => {
  test('a home leva à busca e a escolha abre o consentimento', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('link', { name: 'Encontrar beneficiário' }).click()
    await expect(page).toHaveURL('/busca')

    await page.getByLabel('Buscar beneficiário').fill('Ana')

    // The list names who matched, with the code the reader will carry.
    const results = page.getByRole('listbox', { name: 'Resultados' })
    await expect(results.getByRole('option', { name: 'Ana Souza (BEN-001)' })).toBeVisible()

    await results.getByRole('option', { name: 'Ana Souza (BEN-001)' }).click()

    // The selection is the session of the journey: the consent opens with
    // the beneficiary already named.
    await expect(page).toHaveURL(/\/autorizacao\?beneficiaryId=BEN-001/)
    await expect(page.getByLabel('Beneficiário')).toHaveValue('BEN-001')
  })

  test('o teclado percorre os resultados e entra com o Enter', async ({ page }) => {
    await page.goto('/busca')

    const search = page.getByLabel('Buscar beneficiário')
    await search.fill('Ana')

    const option = page
      .getByRole('listbox', { name: 'Resultados' })
      .getByRole('option', { name: 'Ana Souza (BEN-001)' })
    await expect(option).toBeVisible()

    // No mouse: the arrow walks the list and the Enter chooses.
    await search.press('ArrowDown')
    await search.press('Enter')

    await expect(page).toHaveURL(/\/autorizacao\?beneficiaryId=BEN-001/)
  })

  test('nomeia a busca que não encontra ninguém', async ({ page }) => {
    await page.goto('/busca')

    await page.getByLabel('Buscar beneficiário').fill('ZZZZZ')

    const results = page.getByRole('listbox', { name: 'Resultados' })
    await expect(page.getByText('Nenhum beneficiário encontrado')).toBeVisible()
    await expect(results.getByRole('option')).toHaveCount(0)
  })

  test('a pesquisa avançada filtra pelo código e pela autorização ativa', async ({ page }) => {
    await page.goto('/busca')

    await page.getByRole('button', { name: 'Pesquisa avançada' }).click()
    const dialog = page.getByRole('dialog', { name: 'Pesquisa avançada' })
    await expect(dialog).toBeVisible()

    // The exact code of the contract.
    await dialog.getByLabel('Código do beneficiário').fill('BEN-MARGIN')
    await dialog.getByRole('button', { name: 'Pesquisar' }).click()
    const results = page.getByRole('listbox', { name: 'Resultados' })
    await expect(results.getByRole('option', { name: 'Marina Alves (BEN-MARGIN)' })).toBeVisible()

    // The filter the contract declares: only who has an active
    // authorization — and Marina does not.
    await page.getByRole('button', { name: 'Pesquisa avançada' }).click()
    await dialog.getByLabel('Apenas com autorização ativa').check()
    await dialog.getByRole('button', { name: 'Pesquisar' }).click()

    await expect(page.getByText('Nenhum beneficiário encontrado')).toBeVisible()
    await expect(results.getByRole('option')).toHaveCount(0)
  })

  test('a pesquisa avançada filtra pelo nome e pelo CPF', async ({ page }) => {
    await page.goto('/busca')

    await page.getByRole('button', { name: 'Pesquisa avançada' }).click()
    const dialog = page.getByRole('dialog', { name: 'Pesquisa avançada' })
    const results = page.getByRole('listbox', { name: 'Resultados' })

    // The name is a fragment: the prefix finds the whole beneficiary.
    await dialog.getByLabel('Nome').fill('Marina')
    await dialog.getByRole('button', { name: 'Pesquisar' }).click()
    await expect(results.getByRole('option', { name: 'Marina Alves (BEN-MARGIN)' })).toBeVisible()

    // The CPF is exact, and the API only ever answers the masked form: the
    // reader types the digits, the screen shows the mask. The name of the
    // search above is cleared, so the answer is the CPF's alone.
    await page.getByRole('button', { name: 'Pesquisa avançada' }).click()
    await dialog.getByLabel('Nome').fill('')
    await dialog.getByLabel('CPF').fill('11122233344')
    await dialog.getByRole('button', { name: 'Pesquisar' }).click()
    await expect(results.getByRole('option', { name: 'Marina Alves (BEN-MARGIN)' })).toBeVisible()
    await expect(results.getByText('***.222.111-**')).toBeVisible()
  })
})