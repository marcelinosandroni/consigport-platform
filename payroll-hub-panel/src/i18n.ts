/**
 * Mensagens da interface, em pt-BR. O painel é uma ferramenta interna de um
 * produto brasileiro: toda a copy é em português. Nomes de campo da API
 * continuam em inglês (vide spec §8).
 */
export const MESSAGES: Record<string, Record<string, string>> = {
  common: {
    appName: "Payroll Hub",
    envWarning:
      "DEV/MOCK — Afeta apenas o ambiente DEV/MOCK — nenhum dado ou serviço de produção é acessível a partir de aqui.",
    back: "Voltar",
    edit: "Editar",
    delete: "Excluir",
    save: "Salvar",
    cancel: "Cancelar",
    create: "Criar",
    creating: "Criando...",
    required: "Campo obrigatório.",
    duplicate: "Já existe um registro com este identificador.",
    notFound: "Registro não encontrado.",
    blocked: "Não é possível excluir: o registro está referenciado por {0}.",
    activeSince: "ativo há",
    seconds: "segundos",
    clearAll: "Limpar tudo",
    refresh: "Atualizar",
    statusUp: "Estável",
    statusDegraded: "Degradado",
    statusDown: "Fora do ar",
  },
  nav: {
    dashboard: "Dashboard",
    chaos: "Console de caos",
    beneficiaries: "Beneficiários",
    agreements: "Convênios",
    installments: "Parcelas",
    authorizations: "Autorizações",
    log: "Log de requisições",
  },
  dashboard: {
    title: "Dashboard — Payroll Hub",
    requestsPerMinute: "Requisições por minuto",
    latency: "Latência",
    samples: "amostras",
    lowConfidence: "baixa confiança",
    activePolls: "Polls ativos",
    activePollsDesc: "Operações pendentes lidas nos últimos 30 s",
    health: "Saúde dos serviços",
    mockApi: "API do mock",
    frontend: "Próprio painel",
    latencyCard: "Latência (p95)",
    events: "Últimos eventos",
    noEvents: "Nenhum evento registrado.",
    actorPanel: "painel",
    actorSystem: "sistema",
    actorTest: "teste",
  },
  chaos: {
    title: "Console de caos — Payroll Hub",
    intro: "Toggle que injeta falhas determinísticas no mock da Central. Substitui os cabeçalhos X-Mock-* dos testes manuais.",
    agendaForceError: "Forçar 500 na agenda",
    agendaForceErrorDesc: "Toda GET /beneficiarios/{id}/agenda responde 500.",
    statusForceTimeout: "Forçar timeout no status",
    statusForceTimeoutDesc: "Toda leitura de status dorme o atraso de confirmação antes de responder.",
    rejectByMargin: "Rejeição por margem",
    rejectByMarginDesc: "Toda nova operação é rejeitada com MARGEM_CONSIGNADA_INSUFICIENTE.",
    confirmationDelay: "Atraso de confirmação (s)",
    confirmationDelayDesc: "Substitui o delay fixo do escalonador da transição assíncrona.",
    delayInvalid: "O atraso deve ser um número inteiro entre 2 e 10 segundos.",
    sleeping: "Central dormindo",
    sleepingDesc: "Endpoints de negócio respondem 503 com Retry-After: 30.",
    activeScenarios: "Cenários ativos",
    noneActive: "Nenhum cenário ativo.",
  },
  registries: {
    title: "Cadastros",
    beneficiaries: "Beneficiários",
    agreements: "Convênios",
    installments: "Parcelas",
    authorizations: "Autorizações",
    filter: "Filtrar",
    filterPlaceholder: "Filtrar por identificador ou nome...",
    createModal: "Novo registro",
    id: "Id",
    name: "Nome",
    beneficiary: "Beneficiário",
    agreement: "Convênio",
    value: "Valor",
    dueDate: "Data do desconto",
    status: "Status",
    createdAt: "Criado em",
    open: "Aberta",
    closed: "Fechada",
    authorized: "Autorizado",
    revoked: "Revogado",
    installmentsCount: "Parcelas",
    authorizationsCount: "Autorizações",
    confirmDelete: "Tem certeza que deseja excluir o registro {0}?",
    deleteBlocked: "Bloqueado: referenciado por {0}.",
    created: "Criado com sucesso.",
    updated: "Atualizado com sucesso.",
    deleted: "Excluído com sucesso.",
  },
  log: {
    title: "Log de requisições",
    subtitle: "Últimas 100 requisições recebidas pelo mock, mais recentes primeiro.",
    timestamp: "Horário",
    method: "Método",
    path: "Caminho",
    status: "Status",
    latencyMs: "Latência (ms)",
    origin: "Origem",
    originBackend: "backend",
    originPanel: "painel",
    pause: "Pausar",
    resume: "Retomar",
    paused: "Visualização pausada — a captura continua em segundo plano.",
    noEntries: "Nenhuma requisição capturada ainda.",
  },
};

export function t(path: string, params?: Record<string, string>): string {
  const [namespace, key] = path.split(".");
  let message: unknown = MESSAGES[namespace]?.[key];
  if (typeof message !== "string") {
    message = path;
  }
  if (params) {
    message = String(message).replace(/{(\d+)}/g, (_match, index) =>
      params[index] !== undefined ? params[index] : "{" + index + "}",
    );
  }
  return String(message);
}
