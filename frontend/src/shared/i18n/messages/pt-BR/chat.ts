export const chat = {
  "title": "Atendimento",
  "open": "Abrir atendimento",
  "close": "Fechar",
  "greeting": "Olá! Estou aqui para ajudar com as operações de {{beneficiary}}.",
  "inProgress_one": "{{count}} operação em andamento",
  "inProgress_other": "{{count}} operações em andamento",
  "noBeneficiary": "Olá! Posso ajudar com as operações do seu beneficiário. Selecione o beneficiário na busca para começar.",
  "noOperations": "Não encontrei operações em andamento para {{beneficiary}}.",
  "input": {
    "placeholder": "Escreva sua dúvida…"
  },
  "sending": "Enviando…",
  "quick": {
    "human": "Falar com atendente",
    "receipt": "Baixar comprovante",
    "newPortability": "Nova portabilidade",
    "trail": "Ver trilha desta operação",
    "meaningPending": "O que significa PENDENTE?"
  },
  "tooltip": {
    "receiptDisabled": "O comprovante fica disponível quando a operação chega ao estado terminal."
  },
  "handoff": {
    "title": "Atendimento humano",
    "body": "Um atendente assumiu esta conversa. O assistente de IA está em pausa."
  },
  "refusal": {
    "financial": "Não posso orientar decisões financeiras. Posso mostrar os dados da operação ou te encaminhar a um atendente.",
    "noData": "Não tenho essa informação nos dados da operação.",
    "humanFallback": "Quer falar com um atendente?"
  },
  "source": "Segundo a operação {{protocol}}, atualizada em {{when}}.",
  "statusLabel": {
    "created": "criada",
    "pending": "em andamento",
    "confirmed": "confirmada",
    "completed": "concluída",
    "rejected": "rejeitada",
    "integrationerror": "com falha de integração"
  },
  "statusMeaning": {
    "created": "Criada: a operação foi criada e segue para a Central.",
    "pending": "Em andamento: a Central está confirmando a operação.",
    "confirmed": "Confirmada pela Central; a conclusão será registrada em seguida.",
    "completed": "Concluída: a operação foi concluída com sucesso.",
    "rejected": "Rejeitada: a Central rejeitou a operação.",
    "integrationerror": "Falha de integração: a integração com a Central falhou e será retomada."
  },
  "nextStep": {
    "created": "Próximo passo: aguardar a confirmação da Central.",
    "pending": "Próximo passo: a Central confirma a operação; não há prazo prometido.",
    "confirmed": "Próximo passo: a conclusão será registrada em seguida.",
    "completed": "Próximo passo: nenhuma ação é necessária. Guarde o protocolo para referência.",
    "rejected": "Próximo passo: corrija o motivo apontado pela Central e solicite uma nova portabilidade.",
    "integrationError": "Próximo passo: a Central retoma a integração automaticamente.",
    "unknown": "Próximo passo: não sei dizer com base nos dados da operação."
  },
  "status": {
    "whichProtocol": "De qual operação você quer saber o status? Informe o protocolo (exemplo: PRT-20261128-0001).",
    "notFound": "Não encontrei a operação com o protocolo {{protocol}} nos dados deste beneficiário.",
    "contextLost": "A operação em contexto não pôde ser consultada."
  },
  "meaning": {
    "list": "Posso explicar o significado de cada status: criada, em andamento, confirmada, concluída, rejeitada ou com falha de integração. Qual deles você quer saber?"
  },
  "receipt": {
    "about": "O comprovante é o mesmo PDF da tela de operações e fica disponível quando a operação chega ao estado terminal (concluída ou rejeitada)."
  },
  "trail": {
    "about": "A trilha da operação está na tela de Auditoria: ela mostra, em ordem, tudo o que aconteceu com a operação, sem edições."
  },
  "newPortability": {
    "noBeneficiary": "Informe o beneficiário para iniciar uma nova portabilidade.",
    "confirm": "Para iniciar uma nova portabilidade para {{beneficiary}}, acesse o fluxo de portabilidade com o beneficiário já selecionado."
  },
  "audit": {
    "title": "Trilha da conversa (auditoria)",
    "user": "Você",
    "assistant": "Assistente de IA",
    "system": "Sistema",
    "empty": "Ainda não há nada na trilha desta conversa."
  },
  "unread_one": "{{count}} mensagem não lida",
  "unread_other": "{{count}} mensagens não lidas"
} as const
