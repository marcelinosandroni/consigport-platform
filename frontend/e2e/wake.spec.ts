import { expect, test } from './support/test'

import { authorize, HAPPY_AGREEMENT, HAPPY_BENEFICIARY, REVIEW_CTA } from './support/journey.ts'

/**
 * The wake of the services, in the browser.
 *
 * The free plan of Render puts the API to sleep. The interface keeps its
 * shape while it wakes: the shell paints first, the banner says the
 * services are waking and estimates the wait with what it learned, and a
 * submission attempted against a sleeping API is queued and replayed
 * exactly once. The API being "asleep" is simulated by intercepting the
 * route of the health probe — the same silence a cold service produces.
 */

/** The beneficiary of the happy path: three installments, one closed. */
const PROBE_PATH = '**/api/v1/authorizations/BEN-001'

/** Silences the probe: the service does not answer, as a cold one. */
const silenceTheProbe = async (page: import('@playwright/test').Page) => {
  await page.route(PROBE_PATH, (route) => route.abort('timedout'))
}

/** Lets the probe through again: the services answer. */
const wakeTheProbe = async (page: import('@playwright/test').Page) => {
  await page.unroute(PROBE_PATH)
}

const fillAccount = async (page: import('@playwright/test').Page) => {
  await page.getByLabel('Banco').fill('001')
  await page.getByLabel('Agência').fill('1234')
  await page.getByLabel('Conta').fill('56789-0')
}

/**
 * O aviso só é montado quando o ambiente liga a flag (`VITE_WAKE_ENABLED`):
 * fora do Render não há serviço dormindo para anunciar. Rodando contra um
 * servidor já de pé (`E2E_BASE_URL`), o teste pede a flag explicitamente em
 * vez de falhar por um aviso que, por desenho, não deveria existir.
 */
const avisoLigado =
  process.env.E2E_BASE_URL === undefined || process.env.VITE_WAKE_ENABLED === 'true'

test.describe('o despertar dos serviços', () => {
  test.skip(
    !avisoLigado,
    'exige VITE_WAKE_ENABLED=true no servidor (o aviso é feature de produção)',
  );

  test('pinta a casca primeiro, avisa e estima a espera', async ({ page }) => {
    await silenceTheProbe(page)

    // The shell paints before the services answer: navigation never waits
    // on a warm backend.
    // A casca é o que se mede aqui: sem esperar a hidratação, senão o tempo
    // medido é o da interface — que é outra promessa.
    const startedAt = Date.now()
    await page.goto('/agenda?beneficiaryId=BEN-001', { hydrated: false } as never)
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    expect(Date.now() - startedAt).toBeLessThan(1000)

    // The banner says the services are waking, once, and announces the
    // wait — the declared 60 s, before any wake has been measured.
    const banner = page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })
    await expect(banner).toBeVisible()
    await expect(banner).toContainText('Previsão de 60 s')
    await expect(page.getByRole('progressbar', { name: 'Progresso do despertar' })).toBeVisible()
  })

  test('some o aviso e hidrata os dados quando os serviços acordam', async ({ page }) => {
    await silenceTheProbe(page)
    await page.goto('/agenda?beneficiaryId=BEN-001')

    await expect(page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })).toBeVisible()

    // The services answer again: the banner disappears and the agenda of
    // the beneficiary is on the screen.
    await wakeTheProbe(page)
    await expect(page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })).toHaveCount(0)

    const agenda = page.getByRole('region', { name: 'Parcelas do beneficiário' })
    await expect(agenda.getByText('PAR-001')).toBeVisible()
    await expect(agenda.getByText('PAR-003')).toBeVisible()
  })

  test('guarda o envio e reexecuta uma vez quando os serviços acordam', async ({ page }) => {
    // The consent of the happy path, so the refusal the API gives is the
    // one the closed installment gives — not a missing opt-in.
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    // The services are asleep from the point of view of the browser.
    await silenceTheProbe(page)
    await page.goto('/portabilidade?beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-003')

    // The banner is what the browser knows about the services: the
    // submission happens with the API asleep, not merely quiet.
    await expect(page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })).toBeVisible()

    await fillAccount(page)
    // The submission leaves from the review step's CTA (simulator.cta), the
    // one the simulator owns — the plain submit button is dead.
    await page.getByRole('button', { name: REVIEW_CTA, exact: true }).click()

    // The submission was not lost: the screen says it is saved and will be
    // resent exactly once when the services wake up.
    const queued = page.getByRole('status').filter({ hasText: 'a operação será reenviada uma única vez' })
    await expect(queued).toBeVisible()

    // The wake: the queue replays the attempt once, with the very same
    // idempotency key, and the API refuses a closed installment in earnest.
    await wakeTheProbe(page)
    await expect(page.getByRole('alert')).toContainText('Uma das parcelas não é elegível.')
    await expect(page.getByText('PAR-003', { exact: true }).first()).toBeVisible()

    // The refusal is definitive: the queue retires the entry — the replay
    // was once, not endless.
    await expect
      .poll(() => page.evaluate(() => globalThis.localStorage.getItem('consigport.queue.v1')))
      .toBe('[]')

    // The form is back, with what the reader filled and the message the
    // server gave.
    await expect(page.getByLabel('Conta')).toHaveValue('56789-0')
    await expect(page.getByText('Uma ou mais parcelas não são elegíveis.')).toBeVisible()
  })
})