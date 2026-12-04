import { expect, type Page } from '@playwright/test'

/**
 * The geometric audit of DESIGN §4b, as code.
 *
 * A responsive claim without evidence is a hope. This audit measures the
 * phone instead of describing it: 390×844, the iPhone width. The rules are
 * the four hard ones of §4b.2, and the 11px `label-mono` chrome — section
 * eyebrows, table headers, tags — is the exception the design already
 * declared, never body copy.
 */

/** The width of the phone the audit measures. */
export const MOBILE_WIDTH = 390

/** The height that comes with it. */
export const MOBILE_HEIGHT = 844

/** The body floor of the design: `body-sm`, 13px. */
const TEXT_FLOOR_PX = 13

/** The tap target the thumb needs: 44×44. */
const TAP_TARGET_PX = 44

export type GeometricAudit = {
  /** `document.documentElement.scrollWidth` and the viewport it must fit. */
  readonly scrollWidth: number
  readonly clientWidth: number
  /** Elements wider than the viewport that nothing clips or scrolls. */
  readonly overflowing: readonly string[]
  /** `a` and `button` boxes below the tap target. */
  readonly smallTapTargets: readonly string[]
  /** Rendered sentences below the body floor (the mono chrome excluded). */
  readonly smallText: readonly string[]
}

/**
 * Measures a page at the phone width.
 *
 * @param page the page of the test
 * @param path the route the audit opens
 */
export async function auditAtMobileWidth(page: Page, path: string): Promise<GeometricAudit> {
  await page.setViewportSize({ width: MOBILE_WIDTH, height: MOBILE_HEIGHT })
  await page.goto(path)
  await page.waitForLoadState('networkidle')

  return page.evaluate(
    ({ textFloor, tapTarget }) => {
      const document_ = document.documentElement
      const describe = (element: Element): string =>
        `${element.tagName.toLowerCase()}${element.className === '' ? '' : `.${String(element.className).split(' ').join('.')}`}`.slice(
          0,
          80,
        )

      // An element is only a problem when nothing between it and the root
      // clips or scrolls it away: a table inside its own `overflow-x-auto`
      // is a table that scrolls, not a document that does.
      const isContained = (element: Element): boolean => {
        let current: Element | null = element.parentElement
        while (current !== null && current !== document_) {
          const overflowX = getComputedStyle(current).overflowX
          if (overflowX !== 'visible') {
            return true
          }
          current = current.parentElement
        }
        return false
      }

      const overflowing = [...document_.querySelectorAll('*')]
        .filter((element) => element.getBoundingClientRect().right > document_.clientWidth + 1)
        .filter((element) => !isContained(element))
        .map(describe)
        .slice(0, 5)

      const smallTapTargets = [...document_.querySelectorAll('a, button')]
        .filter((element) => {
          const box = element.getBoundingClientRect()
          return box.width > 0 && box.height > 0 && (box.width < tapTarget || box.height < tapTarget)
        })
        .map((element) => `${describe(element)} "${(element.textContent ?? '').trim().slice(0, 30)}"`)
        .slice(0, 5)

      // The deliberate chrome: section eyebrows, table headers and tags speak
      // `label-mono` at 11px by design. Anything a reader has to read as a
      // sentence is 13px or larger. The exception is inherited: a span inside
      // a mono label speaks the size of its label.
      const isMonoChrome = (element: Element): boolean => {
        let current: Element | null = element
        while (current !== null && current !== document_) {
          if (current.classList.contains('label-mono') || current.classList.contains('font-mono')) {
            return true
          }
          current = current.parentElement
        }
        return false
      }

      const smallText: string[] = []
      for (const element of [...document_.querySelectorAll('*')]) {
        const ownText = [...element.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent ?? '')
          .join('')
          .trim()
        if (ownText.length === 0 || isMonoChrome(element)) {
          continue
        }
        const fontSize = Number.parseFloat(getComputedStyle(element).fontSize)
        if (fontSize < textFloor) {
          smallText.push(`${describe(element)} ${fontSize}px "${ownText.slice(0, 30)}"`)
        }
      }

      return {
        scrollWidth: document_.scrollWidth,
        clientWidth: document_.clientWidth,
        overflowing,
        smallTapTargets,
        smallText: smallText.slice(0, 5),
      }
    },
    { textFloor: TEXT_FLOOR_PX, tapTarget: TAP_TARGET_PX },
  )
}

/**
 * Asserts the four hard rules of §4b.2 for one page.
 *
 * @param page the page of the test
 * @param path the route under audit
 */
export async function expectMobileGeometry(page: Page, path: string): Promise<GeometricAudit> {
  const audit = await auditAtMobileWidth(page, path)

  expect(
    audit.overflowing,
    `overflowing at ${MOBILE_WIDTH}px: ${audit.overflowing.join(', ')}`,
  ).toHaveLength(0)
  expect(audit.scrollWidth, 'the document must not scroll sideways').toBeLessThanOrEqual(
    audit.clientWidth,
  )

  expect(
    audit.smallTapTargets,
    `tap targets below ${TAP_TARGET_PX}px: ${audit.smallTapTargets.join(', ')}`,
  ).toHaveLength(0)

  expect(
    audit.smallText,
    `text below ${TEXT_FLOOR_PX}px: ${audit.smallText.join(', ')}`,
  ).toHaveLength(0)

  return audit
}