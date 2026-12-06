import { expect, test } from '@playwright/test'

/**
 * The operations of the beneficiary: the list that owns the receipt.
 *
 * The reader who already operated wants one screen: which operations are
 * theirs, where each one stands, the trail of each one and the receipt PDF
 * when the operation reached its end. The list reads the same operations
 * the contract publishes, filters them by status, period and protocol, and
 * refuses the receipt while the operation has not concluded — the receipt
 * of an operation in progress is a lie.
 *
 * The spec reads what the screen offers instead of seeding data: every
 * assertion is over the protocols the API already answers for the demo
 * beneficiary, so a fresh operation is never required for the list to be
 * right. Each filter travels in the URL, so the test waits for the address
 * before reading the table the filter leaves behind.
 */

test.describe('As operações do beneficiário', () => {
  test('lista as operações do beneficiário com a trilha e o comprovante', async ({ page }) => {
    await page.goto('/minhas-operacoes?beneficiaryId=BEN-001')

    // The table of the beneficiary, with the columns the contract prints.
    const table = page.getByRole('region', { name: 'Operações do beneficiário' })
    await expect(table).toBeVisible()
    await expect(table.getByRole('columnheader', { name: 'Protocolo' })).toBeVisible()
    await expect(table.getByRole('columnheader', { name: 'Status' })).toBeVisible()

    // Every row carries a protocol of the Central, in the shape the contract
    // declares — and the list is not a promise: it has rows to show.
    const rows = table.getByRole('row').filter({ hasText: /PRT-\d{8}-\d{4}/ })
    expect(await rows.count()).toBeGreaterThan(0)

    // A concluded operation is receipt-worthy: the file downloads with the
    // name of the operation it belongs to, and the trail is one click away.
    const concluded = table.getByRole('row').filter({ has: page.getByText('CONCLUÍDA') }).first()
    const protocol = (await concluded.getByRole('cell').first().textContent())?.trim() ?? ''
    expect(protocol).toMatch(/^PRT-\d{8}-\d{4}$/)

    const receipt = concluded.getByRole('button', { name: 'Baixar comprovante' })
    await expect(receipt).toBeEnabled()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      receipt.click(),
    ])
    expect(download.suggestedFilename()).toBe(`comprovante-${protocol}.pdf`)

    await expect(concluded.getByRole('link', { name: 'Ver trilha' })).toHaveAttribute(
      'href',
      /\/auditoria\?operationId=/,
    )
  })

  test('filtra pelo status e pelo protocolo', async ({ page }) => {
    await page.goto('/minhas-operacoes?beneficiaryId=BEN-001')

    const table = page.getByRole('region', { name: 'Operações do beneficiário' })
    const rows = table.getByRole('row').filter({ hasText: /PRT-\d{8}-\d{4}/ })
    await expect(rows.first()).toBeVisible()

    // The filter of the contract: asking only for the concluded ones keeps
    // the concluded rows and dismisses the rest — the badge of a row that
    // is still running has no place among them.
    await page.getByLabel('Status').selectOption('completed')
    await expect(page).toHaveURL(/status=completed/)
    await expect(rows.first()).toBeVisible()
    await expect(table.getByText('EM ANDAMENTO')).toHaveCount(0)

    // The search by protocol is a prefix: the rows survive their own
    // protocol — and a protocol that matches nothing empties the list at
    // once, with the empty state naming it instead of leaving a table that
    // lies.
    const search = page.getByPlaceholder('Buscar por protocolo')
    await search.fill('PRT-2026')
    await search.press('Enter')
    await expect(page).toHaveURL(/search=PRT-2026/)
    await expect(rows.first()).toBeVisible()

    await search.fill('PRT-00000000-0000')
    await expect(rows).toHaveCount(0)
    await expect(page.getByText('Nenhuma operação encontrada')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Buscar outro beneficiário' })).toBeVisible()
  })

  test('pede o beneficiário antes de listar qualquer operação', async ({ page }) => {
    await page.goto('/minhas-operacoes')

    // Without a beneficiary there is no list and no invented row: the
    // screen says what is missing and where to fix it.
    await expect(page.getByText('Selecione um beneficiário para ver as operações')).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Buscar outro beneficiário' })).toBeVisible()
  })
})