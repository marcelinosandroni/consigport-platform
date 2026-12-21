import { expect, test } from '@playwright/test'

test.describe('Payroll Hub panel', () => {
  test('loads the dashboard and reads the live metrics through the proxy', async ({ page }) => {
    const metrics = page.waitForResponse(
      (response) => response.url().includes('/_panel/metrics') && response.status() === 200,
    )
    await page.goto('/')
    await metrics
    // O título da página é o do design: cada tela nomeia a si mesma no h1.
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible()
    await expect(page.getByText('Payroll Hub').first()).toBeVisible()
  })

  test('lists the seeded beneficiaries from the mock registry', async ({ page }) => {
    const registry = page.waitForResponse(
      (response) => response.url().includes('/_panel/registry') && response.status() === 200,
    )
    await page.goto('/#/cadastros/beneficiarios')
    await registry
    await expect(page.getByText('BEN-001').first()).toBeVisible()
  })

  test('opens the chaos console', async ({ page }) => {
    await page.goto('/#/caos')
    await expect(page.getByRole('heading', { name: 'Simulação de falhas', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Impacto', exact: true })).toBeVisible()
  })
})
