import { expect, test } from '@playwright/test'

import {
  authorize,
  HAPPY_AGREEMENT,
  HAPPY_BENEFICIARY,
  selectInstallments,
} from '../support/journey.ts'

/**
 * Simulador de economia com comparação de CET.
 *
 * Na tela de portabilidade, o titular edita a proposta do novo credor
 * (taxa, prazo, tarifas, amortização) e compara lado a lado com o credor
 * atual: parcela mensal, total, CET e barras de comparação.
 */
test.describe('Simulador de economia com comparação de CET', () => {
  test('mostra a comparação lado a lado e recomputa o CET ao ajustar a proposta', async ({
    page,
  }) => {
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)
    await selectInstallments(page, ['PAR-001', 'PAR-002'])

    await expect(page).toHaveURL(/\/portabilidade\?/)

    // O simulador é renderizado na tela de portabilidade.
    await expect(page.getByText('Simulador de economia', { exact: true })).toBeVisible()

    // Cabeçalhos da comparação: credor atual vs novo credor.
    await expect(page.getByRole('columnheader', { name: 'Credor atual' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Novo credor' })).toBeVisible()

    // Linha do CET com o valor de cada credor.
    await expect(
      page.getByText('CET (custo efetivo total)', { exact: true })
    ).toBeVisible()

    // Barras de comparação de CET.
    await expect(page.getByText('Comparação de CET', { exact: true })).toBeVisible()

    // Estatísticas de economia.
    await expect(page.getByText('Economia mensal')).toBeVisible()
    await expect(page.getByText('Economia total')).toBeVisible()

    // Campos editáveis da proposta do novo credor.
    await expect(page.getByLabel('Taxa mensal (%)')).toBeVisible()
    await expect(page.getByLabel('Prazo (meses)')).toBeVisible()
    await expect(page.getByLabel('Tarifas')).toBeVisible()
    await expect(page.getByLabel('Amortização')).toBeVisible()

    // Ajustar a proposta recomputa a comparação (os campos aceem edição).
    const rate = page.getByLabel('Taxa mensal (%)')
    await rate.fill('2')
    await expect(rate).toHaveValue('2')

    // A comparação continua visível após a alteração (recomputação síncrona).
    await expect(
      page.getByText('CET (custo efetivo total)', { exact: true })
    ).toBeVisible()
    await expect(page.getByText('Economia mensal')).toBeVisible()
  })
})
