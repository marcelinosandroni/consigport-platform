/**
 * O despertar dos serviços.
 *
 * O plano gratuito do Render coloca os serviços para dormir: o produto
 * abraça o despertar em vez de escondê-lo — avisa, estima e espera junto
 * com quem usa. As chaves vivem aqui (task 5.6): um dono por namespace.
 */

export const wake = {
  /** O aviso principal: o leitor de tela o anuncia uma vez. */
  waking: 'Os serviços estavam dormindo e estão acordando.',
  /** O tempo estimado, aprendido com os últimos despertares medidos. */
  wakingEta: 'Previsão de {{seconds}} s, aprendida com os últimos despertares.',
  /** O tempo estimado sem histórico: o fallback de 60 s, dito na tela. */
  wakingEtaFallback:
    'Previsão de {{seconds}} s — a plataforma ainda está aprendendo quanto tempo o despertar leva.',
  /** O nome da barra de progresso para quem navega com leitor de tela. */
  progress: 'Progresso do despertar',
  /** A falha persistente: o aviso some do caminho e oferece a saída. */
  down: 'Os serviços não responderam.',
  downBody: 'A API não respondeu às últimas tentativas. Tente de novo agora.',
  retry: 'Tentar de novo',
  /** A tela que espera os dados enquanto os serviços acordam. */
  hydrating: 'Os dados chegam assim que os serviços acordam.',
  skeleton: 'Carregando',
  /** A fila de reexecução da task 5.5. */
  queued:
    'Envio guardado: a operação será reenviada uma única vez quando os serviços acordarem.',
  replaying: 'Reenviando a operação…',
  replayFailed: 'O reenvio foi recusado. A operação voltou ao formulário.',
} as const