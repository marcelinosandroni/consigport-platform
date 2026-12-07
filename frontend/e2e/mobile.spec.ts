import { expect, test } from '@playwright/test'

import { expectMobileGeometry, MOBILE_HEIGHT, MOBILE_WIDTH } from './support/geometric-audit.ts'
import { authorize, HAPPY_AGREEMENT, HAPPY_BENEFICIARY } from './support/journey.ts'

/**
 * The phone, measured.
 *
 * DESIGN §4b: the mobile viewport is named — 390px, the iPhone width — and
 * the four hard rules are law: no horizontal scroll, no tap target below
 * 44×44, no body text below 13px, and nothing that only exists above 768px.
 * The audit measures the pages instead of describing them.
 */

test.describe('O telefone de 390px', () => {
  test('a home não rola para os lados e respeita os alvos de toque', async ({ page }) => {
    await expectMobileGeometry(page, '/')

    // Every `href="#..."` the shell offers names a target that exists.
    const anchors = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="#"]')].map((anchor) => anchor.getAttribute('href') ?? ''),
    )
    for (const href of anchors) {
      await expect(page.locator(href), `the target of ${href} must exist`).toHaveCount(1)
    }
  })

  test('a autorização cabe no telefone, do formulário ao envio', async ({ page }) => {
    await expectMobileGeometry(page, '/autorizacao')

    // The primary action of the screen is visible and tappable without a
    // sideways scroll: the one call to action a phone shows must not need a
    // gesture the reader does not know to try.
    const submit = page.getByRole('button', { name: 'Autorizar' })
    await expect(submit).toBeVisible()
    const box = await submit.boundingBox()
    expect(box, 'the submit must have a box').not.toBeNull()
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0)
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(MOBILE_WIDTH)
    expect(box?.y ?? -1).toBeGreaterThanOrEqual(0)
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(MOBILE_HEIGHT)
  })

  test('a agenda não rola o documento no telefone', async ({ page }) => {
    // The consent first: the agenda only answers to a beneficiary who opted
    // in, and the audit has to read the real screen.
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    // The table of installments is wide by nature: the law is that the
    // *document* never scrolls sideways — the table owns its own scroll.
    const audit = await expectMobileGeometry(page, `/agenda?beneficiaryId=${HAPPY_BENEFICIARY}`)

    // The agenda of an authorized beneficiary answers with the table, not
    // with a state screen: the content reflows instead of hiding.
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toBeVisible()
    expect(audit.scrollWidth).toBeLessThanOrEqual(audit.clientWidth)
  })
})