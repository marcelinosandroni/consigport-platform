/**
 * As etapas do fluxo de portabilidade.
 *
 * Um módulo por namespace (regra 5.6): as chaves do stepper são deste arquivo
 * e de mais ninguém. A frase de cada etapa é uma regra, não uma promessa:
 * ela diz o que a etapa exige, em uma linha.
 */
export const guidedFlow = {
  "label": "Etapas da transação",
  "flow": "fluxo determinístico",
  "counter": "Etapa",
  "current": "Atual",
  "pending": "Aguardando",
  "done": "Concluída",
  "stepAuthorize": "Autorizar",
  "stepAuthorizeRule": "O consentimento do beneficiário",
  "stepAuthorizeNote": "Opt-in digital",
  "stepInstallments": "Escolher parcelas",
  "stepInstallmentsRule": "Somente as elegíveis",
  "stepInstallmentsNote": "Seleção por parcela",
  "stepAccount": "Conta de recebimento",
  "stepAccountRule": "Validada uma vez",
  "stepAccountNote": "Banco, agência e conta",
  "stepTrack": "Acompanhar",
  "stepTrackRule": "Até a Central confirmar",
  "stepTrackNote": "Status por polling"
} as const