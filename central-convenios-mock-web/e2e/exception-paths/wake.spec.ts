import { expect, test } from '@playwright/test'

import { authorize, HAPPY_AGREEMENT, HAPPY_BENEFICIARY } from '../support/journey'

/**
 * O despertar dos serviços (BEN-001).
 *
 * A API da Central pode estar dormindo (plano gratuito do Render). A
 * interface pinta a casca primeiro, avisa o despertar e estima a espera, e
 * um envio contra a API dormindo é colocado na fila e reenviado uma única
 * vez quando os serviços acordam.
 */
const PROBE_PATH = '**/api/v1/authorizations/BEN-001'

/** Silencia o probe: a Central não responde, como um serviço frio. */
const silenceTheProbe = async (page: import('@playwright/test').Page) => {
  await page.route(PROBE_PATH, (route) => route.abort('timedout'))
}

/** Libera o probe de novo: os serviços respondem. */
const wakeTheProbe = async (page: import('@playwright/test').Page) => {
  await page.unroute(PROBE_PATH)
}

const fillAccount = async (page: import('@playwright/test').Page) => {
  await page.getByLabel('Banco').fill('001')
  await page.getByLabel('Agência').fill('1234')
  await page.getByLabel('Conta').fill('56789-0')
  await page.getByLabel('Credor').fill('ConsigPort')
}

test.describe('O despertar dos serviços', () => {
  test('pinta a casca primeiro, avisa e estima a espera', async ({ page }) => {
    await silenceTheProbe(page)

    // A casca pinta antes dos serviços responderem: a navegação nunca espera
    // por um backend quente.
    const startedAt = Date.now()
    await page.goto('/agenda?beneficiaryId=BEN-001')
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    expect(Date.now() - startedAt).toBeLessThan(1000)

    // O banner diz que os serviços estavam dormindo e estima a espera.
    const banner = page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })
    await expect(banner).toBeVisible()
    await expect(banner).toContainText('Previsão de 60 s')
    await expect(page.getByRole('progressbar', { name: 'Progresso do despertar' })).toBeVisible()
  })

  test('some o aviso e hidrata os dados quando os serviços acordam', async ({ page }) => {
    await silenceTheProbe(page)
    await page.goto('/agenda?beneficiaryId=BEN-001')
    await expect(page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })).toBeVisible()

    // Os serviços respondem de novo: o banner some e a agenda do
    // beneficiário fica na tela.
    await wakeTheProbe(page)
    await expect(page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })).toHaveCount(0)

    const agenda = page.getByRole('region', { name: 'Parcelas do beneficiário' })
    await expect(agenda.getByText('PAR-001')).toBeVisible()
    await expect(agenda.getByText('PAR-003')).toBeVisible()
  })

  test('guarda o envio e reexecuta uma vez quando os serviços acordam', async ({ page }) => {
    // O consentimento do caminho feliz, para que a recusa da API seja a da
    // parcela fechada — e não a falta de opt-in.
    await authorize(page, HAPPY_BENEFICIARY, HAPPY_AGREEMENT)

    // Os serviços estão dormindo do ponto de vista do navegador.
    await silenceTheProbe(page)
    await page.goto('/portabilidade?beneficiaryId=BEN-001&agreementId=AGR-001&installments=PAR-003')

    // O banner é o que o navegador sabe dos serviços: o envio acontece com
    // a API dormindo, não apenas quieta.
    await expect(page.getByRole('status').filter({ hasText: 'Os serviços estavam dormindo' })).toBeVisible()

    await fillAccount(page)
    await page.getByRole('button', { name: 'Enviar operação' }).click()

    // O envio não se perdeu: a tela diz que está salva e será reenviada uma
    // única vez quando os serviços acordarem.
    const queued = page.getByRole('status').filter({ hasText: 'a operação será reenviada uma única vez' })
    await expect(queued).toBeVisible()

    // O despertar: a fila reproduz a tentativa uma vez, com a mesma chave
    // de idempotência, e a API recusa a parcela fechada a sério.
    await wakeTheProbe(page)
    await expect(page.getByRole('alert')).toContainText('Uma das parcelas não é elegível.')
    await expect(page.getByText('PAR-003', { exact: true }).first()).toBeVisible()

    // A recusa é definitiva: a fila retira a entrada — a replay foi uma,
    // não interminável.
    await expect
      .poll(() => page.evaluate(() => globalThis.localStorage.getItem('consigport.queue.v1')))
      .toBe('[]')

    // O formulário volta, com o que o leitor preencheu e a mensagem do
    // servidor.
    await expect(page.getByLabel('Conta')).toHaveValue('56789-0')
    await expect(page.getByText('Uma ou mais parcelas não são elegíveis.')).toBeVisible()
  })
})
