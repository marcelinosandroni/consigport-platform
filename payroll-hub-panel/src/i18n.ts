/**
 * Catálogo de cópia do painel, em pt-BR.
 *
 * Os identificadores das chaves estão em inglês; os valores entregues ao
 * operador são em português brasileiro. O painel é uma ferramenta interna de
 * um produto brasileiro (§4.2 da especificação do painel).
 */

export const PT_BR = {
  // Shell
  appTitle: 'Payroll Hub',
  appSubtitle: 'Painel operacional da Central simulada',
  skipLink: 'Pular para o conteúdo',
  envLabel: 'AMBIENTE DEV/MOCK',
  envText:
    'afeta apenas esta simulação. Nenhum dado ou serviço de produção é acessível daqui. Este aviso não pode ser descartado.',
  lastUpdated: (s: string) => `Atualizado ${s}`,

  // KPIs
  kpiRequestsToday: 'Requisições hoje',
  kpiLatencyP50: 'Latência p50',
  kpiLatencyP95: 'Latência p95',
  kpiActivePolls: 'Polls ativos',
  kpiWindow: 'últimos 15 minutos',
  kpiSamples: (vars: Vars) => `sobre ${vars.s} amostra${vars.s === 1 ? '' : 's'}`,
  kpiLowConfidence: 'baixa confiança',
  kpiPollsHelp: 'operações PENDENTE lidas há menos de 30 s',
  kpiNone: '—',

  // Chart
  chartTitle: 'Requisições por minuto',
  chartWindow: 'últimos 15 minutos, um bucket por minuto',
  chartEmpty: 'Sem requisições na janela.',
  chartAxisLabel: 'minuto',

  // Health
  healthTitle: 'Saúde dos serviços',
  healthMockApi: 'Mock API',
  healthFrontend: 'Frontend',
  healthLatency: 'Latência',
  healthUp: 'UP',
  healthDegraded: 'DEGRADED',
  healthDown: 'DOWN',
  healthDetailMockUp: 'serviço simulado respondendo',
  healthDetailMockDegraded: 'cenários de caos ativos',
  healthDetailLatencySamples: (vars: Vars) =>
    `p95 sobre ${vars.s} amostra${vars.s === 1 ? '' : 's'}`,
  healthDetailFrontendFresh: 'heartbeat do painel (cliente)',
  healthDetailFrontendStale: 'sem dados recentes do painel',

  // Scenarios
  scenariosTitle: 'Cenários ativos',
  scenariosNone: 'Nenhum cenário ativo.',
  scenariosActiveFor: (s: number) => `ativo há ${s}s`,
  scenarioAgendaForceError: 'Agenda com erro forçado (500)',
  scenarioStatusForceTimeout: 'Leitura de status com atraso forçado',
  scenarioRejectByMargin: 'Rejeição por margem forçada',
  scenarioSleeping: 'Central dormindo (503)',
  scenariosClearAll: 'Desligar todos os cenários',

  // Events
  eventsTitle: 'Últimos eventos',
  eventsEmpty: 'Sem eventos registrados.',
  colTimestamp: 'Instante',
  colType: 'Tipo',
  colActor: 'Ator',
  colDetail: 'Detalhe',
  actorPanel: 'panel',
  actorTest: 'test',
  actorSystem: 'system',

  // Reset
  resetLabel: 'Restaurar fixtures',
  resetConfirm:
    'Isso encerra operações em andamento e restaura as fixtures (BEN-001, BEN-REJ, BEN-MARGIN, BEN-TIMEOUT, AGR-001..005, PAR-001..PAR-301). Confirmar?',
  resetOk: 'Fixtures restauradas e contadores zerados.',
  resetError: 'Falha ao restaurar as fixtures.',
} as const

type Key = keyof typeof PT_BR
type Vars = Record<string, string | number>

export function t(key: Key, vars?: Vars): string {
  let value: unknown = PT_BR[key]
  if (typeof value === 'function') {
    value = (value as (v: Vars) => string)(vars ?? {})
  }
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = String(value).replace(new RegExp(`{${name}}`, 'g'), String(replacement))
    }
  }
  return String(value)
}
