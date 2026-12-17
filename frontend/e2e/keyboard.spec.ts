import { expect, test } from './support/test'

import { HAPPY_AGREEMENT, HAPPY_BENEFICIARY } from './support/journey.ts'

/**
 * The journey, hands off.
 *
 * A reader who never touches the pointer has to be able to do everything a
 * reader with a mouse does: jump the navigation, follow a link, fill the
 * consent and send it. The keyboard is also the one that proves the focus is
 * visible — a ring that only appears for the mouse is a ring nobody sees.
 */

test.describe('A navegação só por teclado', () => {
  test('o primeiro Tab pula para o conteúdo, com o foco visível', async ({ page }) => {
    await page.goto('/')

    // The first stop of the keyboard is the skip link — not the brand, not
    // the navigation.
    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Pular para o conteúdo' })
    await expect(skipLink).toBeFocused()

    // The focus is visible: the hairline of the design shows where the reader
    // is, and the link enters the viewport instead of hiding above it.
    const ring = await page.evaluate(() => {
      const element = document.activeElement
      if (element === null) {
        return null
      }
      const style = getComputedStyle(element)
      return { width: style.outlineWidth, style: style.outlineStyle }
    })
    expect(ring, 'the skip link must paint its focus ring').not.toBeNull()
    expect(ring?.width).toBe('2px')
    expect(ring?.style).toBe('solid')

    // The jump lands on the content the link names: the address carries the
    // fragment and the content it names is on the screen.
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#conteudo$/)
    await expect(page.locator('main#conteudo')).toBeInViewport()
  })

  test('o teclado percorre a navegação e entra com o Enter', async ({ page }) => {
    await page.goto('/')

    // Walk the tab order until the navigation link the test wants is the one
    // the keyboard is on: no mouse, no shortcut, just Tab. A navegação é a da
    // jornada (BUSCAR · MINHAS OPERAÇÕES), não mais uma lista de destinos.
    const searchLink = page.getByRole('link', { name: 'Buscar', exact: true })
    for (let step = 0; step < 16; step += 1) {
      await page.keyboard.press('Tab')
      if (await searchLink.evaluate((element) => element === document.activeElement)) {
        break
      }
    }
    await expect(searchLink).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/busca')
  })

  test('o consentimento inteiro é digitado e enviado pelo teclado', async ({ page }) => {
    await page.goto('/autorizacao')

    await page.getByLabel('Beneficiário').focus()
    await page.keyboard.type(HAPPY_BENEFICIARY)
    await page.getByLabel('Convênio').focus()
    await page.keyboard.type(HAPPY_AGREEMENT)

    // O opt-in é explícito: o teclado marca o visto como o mouse marcaria.
    await page.getByRole('checkbox').focus()
    await page.keyboard.press('Space')

    // The submit answers to the Enter of the keyboard like it answers to a
    // click, and the journey opens the agenda of the beneficiary.
    await page.getByRole('button', { name: 'Autorizar' }).focus()
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(new RegExp(`/agenda\\?beneficiaryId=${HAPPY_BENEFICIARY}`))
    await expect(page.getByRole('region', { name: 'Parcelas do beneficiário' })).toBeVisible()
  })
})