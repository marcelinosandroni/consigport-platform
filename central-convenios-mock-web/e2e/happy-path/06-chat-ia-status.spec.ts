import { expect, test } from '@playwright/test'

/**
 * Chat IA com consulta de status.
 *
 * O painel de atendimento está disponível em todas as telas. O titular abre
 * o chat, consulta o status de uma operação pelo protocolo e o assistente
 * responde citando a origem dos dados, sem inventar informações.
 */
test.describe('Chat IA — consulta de status', () => {
  test('abre o painel e o assistente responde à consulta de status', async ({
    page,
  }) => {
    await page.goto('/')

    // O botão flutuante abre o dock do chat.
    const openChat = page.getByLabel('Abrir atendimento')
    await expect(openChat).toBeVisible()
    await openChat.click()

    // O painel se expande com o cabeçalho e o campo de entrada.
    await expect(page.getByText('Atendimento', { exact: true })).toBeVisible()
    const input = page.getByPlaceholder('Escreva sua dúvida…')
    await expect(input).toBeVisible()

    // Consulta de status por protocolo (protocolo de teste do mock: BEN-001).
    await input.fill('Qual o status da operação PRT-20261123-0001?')
    await input.press('Enter')

    const messages = page.getByTestId('ai-chat-messages')
    await expect(messages).toBeVisible()
    // O assistente responde citando o protocolo consultado.
    await expect(messages).toContainText('PRT-20261123-0001')
    // E apresenta uma sentença de status (protocolo encontrado ou não).
    await expect(messages).toContainText(/não encontrei|protocolo/i)
  })
})
