import { expect, test, type Page } from '@playwright/test'

/**
 * The assistant of the chat, docked on every screen.
 *
 * The panel answers from the data the screens already read, and it refuses
 * what the data cannot back: a financial orientation, a fact nobody wrote.
 * The spec proves what a reader sees and hears — the greeting, the answers
 * by the quick replies, the handoff to a human channel that pauses the
 * assistant, the trail of the conversation, and the same panel in Spanish
 * and English, because the choice of the language reaches the dock too.
 */

/** The panel is closed until the reader asks for it. */
const openPanel = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Abrir atendimento' }).click()
}

/** The only field of the panel: where the reader writes. */
const question = (page: Page) => page.getByPlaceholder('Escreva sua dúvida…')

test.describe('O assistente de atendimento', () => {
  test('abre com o cumprimento e devolve o foco à escrita', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await expect(page.getByRole('heading', { name: 'Atendimento' })).toBeVisible()
    // Without a beneficiary in the session, the assistant says what to do
    // instead of inventing a reader it does not have.
    await expect(
      page
        .getByText(
          'Olá! Posso ajudar com as operações do seu beneficiário. Selecione o beneficiário na busca para começar.',
        )
        .first(),
    ).toBeVisible()
    await expect(question(page)).toBeFocused()
  })

  test('pede o protocolo e recusa o que os dados não têm', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    // A question of status without a protocol: the assistant asks which
    // operation, it does not guess.
    await question(page).fill('Qual o status da minha operação?')
    await question(page).press('Enter')
    await expect(
      page
        .getByText(
          'De qual operação você quer saber o status? Informe o protocolo (exemplo: PRT-20261128-0001).',
        )
        .first(),
    ).toBeVisible()

    // A question the operation data cannot answer: the refusal names the
    // limit and offers the human channel.
    await question(page).fill('Qual a previsão do tempo?')
    await question(page).press('Enter')
    await expect(
      page
        .getByText('Não tenho essa informação nos dados da operação. Quer falar com um atendente?')
        .first(),
    ).toBeVisible()
  })

  test('explica o significado de um status pelo atalho', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await page.getByRole('button', { name: 'O que significa PENDENTE?' }).click()

    await expect(
      page.getByText('Em andamento: a Central está confirmando a operação.').first(),
    ).toBeVisible()
  })

  test('recusa a orientação financeira sem inventar números', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await question(page).fill('Vale a pena fazer a portabilidade?')
    await question(page).press('Enter')

    await expect(
      page
        .getByText(
          'Não posso orientar decisões financeiras. Posso mostrar os dados da operação ou te encaminhar a um atendente.',
        )
        .first(),
    ).toBeVisible()
  })

  test('entrega a conversa a um atendente e pausa o assistente', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await page.getByRole('button', { name: 'Falar com atendente' }).click()

    // The handoff is said twice on purpose: the answer of the turn and the
    // banner that will not let the reader forget it.
    await expect(
      page.getByText('Um atendente assumiu esta conversa. O assistente de IA está em pausa.').first(),
    ).toBeVisible()
    await expect(page.getByText('Atendimento humano').first()).toBeVisible()

    // The assistant is paused: the field refuses the writing.
    await expect(question(page)).toBeDisabled()
  })

  test('o atalho de trilha e de comprovante explicam onde eles estão', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await page.getByRole('button', { name: 'Ver trilha desta operação' }).click()
    await expect(
      page
        .getByText(
          'A trilha da operação está na tela de Auditoria: ela mostra, em ordem, tudo o que aconteceu com a operação, sem edições.',
        )
        .first(),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Baixar comprovante' }).click()
    await expect(
      page
        .getByText(
          'O comprovante é o mesmo PDF da tela de operações e fica disponível quando a operação chega ao estado terminal (concluída ou rejeitada).',
        )
        .first(),
    ).toBeVisible()
  })

  test('o atalho de nova portabilidade leva o leitor ao fluxo', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await page.getByRole('button', { name: 'Nova portabilidade' }).click()

    await expect(page).toHaveURL('/portabilidade')
    await expect(
      page.getByText('Nenhuma parcela selecionada. Escolha as parcelas na agenda.'),
    ).toBeVisible()
  })

  test('registra a conversa na trilha de auditoria do atendimento', async ({ page }) => {
    await page.goto('/')
    await openPanel(page)

    await question(page).fill('Qual o status da minha operação?')
    await question(page).press('Enter')
    const answer =
      'De qual operação você quer saber o status? Informe o protocolo (exemplo: PRT-20261128-0001).'
    await expect(page.getByText(answer).first()).toBeVisible()

    // The conversation is registered, not only spoken: the trail names who
    // said what, in the order it was said.
    await page.getByText('Trilha da conversa (auditoria)').click()
    await expect(page.getByText('Assistente de IA').last()).toBeVisible()
    await expect(page.getByText('Você').last()).toBeVisible()
    await expect(page.getByText(answer).last()).toBeVisible()
  })

  test('fala espanhol quando o leitor escolhe o espanhol', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('combobox').selectOption('es')

    await page.getByRole('button', { name: 'Abrir atención' }).click()

    await expect(page.getByRole('heading', { name: 'Atención' })).toBeVisible()
    await expect(
      page
        .getByText(
          'Hola! Puedo ayudar con las operaciones de su beneficiario. Seleccione al beneficiario en la búsqueda para comenzar.',
        )
        .first(),
    ).toBeVisible()
  })

  test('fala inglês quando o leitor escolhe o inglês', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('combobox').selectOption('en')

    await page.getByRole('button', { name: 'Open support' }).click()

    await expect(page.getByRole('heading', { name: 'Support' })).toBeVisible()
    await expect(
      page
        .getByText(
          "Hi! I can help with your beneficiary's operations. Select the beneficiary in the search to get started.",
        )
        .first(),
    ).toBeVisible()
  })
})