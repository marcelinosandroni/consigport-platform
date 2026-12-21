# 🎯 PLAN — a task em voo

> 🛑 **Regra fixa (agente de IA, leia antes de codar):**
> Existe **exatamente uma** task `[-]` neste arquivo. Se houver duas, o agente parou no
> lugar errado.
> Task maior que uma hora **é dividida antes de começar**. Nunca pule etapa: implemente,
> teste, cole a evidência, commite.
> Estados: `[ ]` a fazer, `[-]` em andamento, `[x]` feito.
>
> Catálogo completo: [`BACKLOG.md`](./BACKLOG.md). Visão macro:
> [`ROADMAP.md`](./ROADMAP.md). Regras: [`../AGENTS.md`](../AGENTS.md).

---

## Fase 0 — Fundação: concluída ✅

> Arquivada em [`history/phases/phase-0-finished.md`](./history/phases/phase-0-finished.md).
> Tag [`v0.1.0`](https://github.com/marcelinosandroni/consigport-platform/releases/tag/v0.1.0)
> publicada com as três imagens no GHCR e o staging validado.

### Critérios de saída da fase

- [x] Todas as tasks `[x]` com evidência colada
- [x] `docker compose config -q` verde
- [x] `./mvnw -N validate` e scaffolds compilando
- [x] `npm ci --prefix frontend && npm run --prefix frontend build` verde
- [x] Contratos válidos no Spectral
- [x] Job de documentação verde no PR
- [x] `SDD/docs/EVIDENCE.md` atualizado
- [x] Tag `v0.1.0`

---

## Fase 1 — Central mock: concluída ✅

> Arquivada em [`history/phases/phase-1-finished.md`](./history/phases/phase-1-finished.md).
> Tag `v0.2.0` publicada com a imagem do mock no GHCR.

### Tasks

- [x] **1.1 — Store em memória, fixtures e administração**
      Estado determinístico reiniciável com `ConcurrentHashMap`; fixtures do
      `ARCHITECTURE.md` §4; `POST /_admin/reset` → `204` e `GET /_admin/state` com o
      estado completo.
- [x] **1.2 — Consulta de agenda**
      `GET /beneficiarios/{id}/agenda` em PT com `parcelaId`, `convenioId`, `valor`,
      `dataDesconto` e `status`; `404` para beneficiário desconhecido e `403` sem
      autorização registrada (BR-01).
- [x] **1.3 — Opt-in de autorização**
      `POST /autorizacoes` → `201` com `autorizacaoId`; repetição devolve `200` com o
      mesmo id (BR-02); campos vazios → `400 REQUISICAO_INVALIDA`.
- [x] **1.4 — Submissão de portabilidade**
      `POST /operacoes-portabilidade` → `202` com protocolo `PRT-yyyyMMdd-NNNN`; estado
      inicial `PENDENTE`; parcelas inexistentes ou fechadas → `422 PARCELA_INVALIDA`.
- [x] **1.5 — Consulta de status com `Retry-After`**
      Antes do delay → `204` com `Retry-After: 2`; depois → `200` com `CONFIRMADA` ou
      `REJEITADA`; protocolo desconhecido → `404 OPERACAO_NAO_ENCONTRADA`.
- [x] **1.6 — HMAC e idempotência**
      Assinatura inválida ou timestamp fora de ±300 s → `401 ASSINATURA_INVALIDA`; mesma
      `Idempotency-Key` e payload igual → mesmo protocolo; payload diferente →
      `409 IDEMPOTENCIA_CONFLITO`.
- [x] **1.7 — Caos determinístico e contrato publicado**
      `-REJ` e soma acima de `5000.00` → `REJEITADA` com
      `MARGEM_CONSIGNADA_INSUFICIENTE`; `-TIMEOUT` atrasa os dois primeiros GETs; headers
      `X-Mock-Delay-Ms` e `X-Mock-Force-Error`; contrato exportado idêntico a
      `contracts/central-api.yaml`.

---

## Fase 2 — Backend core: concluída ✅

> Arquivada em [`history/phases/phase-2-finished.md`](./history/phases/phase-2-finished.md).
> Tag `v0.3.0` publicada com as três imagens no GHCR e o staging validado.

### Tasks

- [x] **2.1 — Esqueleto hexagonal e regras ArchUnit**
      `domain` sem Spring, JPA, Jackson ou HTTP; `application` só importa `domain`;
      `config` é o único composition root; regra verificada por `HexagonalArchitectureTest`.
- [x] **2.2 — Value objects compartilhados**
      `BeneficiaryId`, `AgreementId`, `InstallmentId`, `IdempotencyKey`, `Money` e
      `ReceivingAccount` com validação no construtor e igualdade por valor.
- [x] **2.3 — Agregado de autorização**
      `Authorization` com identidade, beneficiário, convênio e `createdAt`;
      `AuthorizationRepository` com `findByBeneficiaryAndAgreement` e `save`, sem anotação
      de framework.
- [x] **2.4 — Agregado de portabilidade e máquina de estados**
      `PortabilityOperation` com ao menos uma parcela, total igual à soma e snapshot
      imutável; transições apenas as da tabela de estados do `ARCHITECTURE.md` §7.
- [x] **2.5 — Evento de auditoria append-only**
      `OperationEvent` com os campos do `ARCHITECTURE.md` §2, sem mutadores públicos;
      `eventType` restrito ao enum; porta de repositório apenas com `append` e consultas.
- [x] **2.6 — Registro e consulta de autorização**
      `RegisterAuthorization` idempotente: repetir o opt-in devolve o registro existente e
      replica o consentimento na Central pela porta; `FindAuthorization` consulta o
      registro; `Clock` injetado.
- [x] **2.7 — Consulta de agenda com ACL**
      `AgendaGateway` e `Installment` no domínio; `CentralAcl` traduz o contrato PT da
      Central para o domínio EN; `403` sem autorização e `404` repassado.
- [x] **2.8 — Persistência e migração V1**
      DDL do `ARCHITECTURE.md` §6 com três tabelas, índices, constraints e trigger
      append-only; status restrito por `CHECK`; snapshot em JSONB não vazio.
- [x] **2.9 — Início da operação com idempotência**
      `POST /portability-operations` exige `Idempotency-Key`; o replay devolve `202` com
      `Idempotent-Replay: true`; payload divergente → `409 IDEMPOTENCY_CONFLICT`; parcela
      inelegível → `422`.
- [x] **2.10 — Assinatura HMAC e envio à Central**
      `HmacSigner` reproduz o vetor de `contracts/hmac-vector.json`; `CentralHttpClient`
      submete a operação assinada; `CREATED` → `PENDING` com `protocol`; falha após
      retries → `INTEGRATION_ERROR`.
- [x] **2.11 — Polling resiliente**
      `PollOperation` acompanha a Central até o estado terminal; intervalo de 2 s e lote
      de 20; honora o `Retry-After`; `204` gera `POLL_ATTEMPT`; o reenvio usa a mesma
      `Idempotency-Key`.
- [x] **2.12 — Auto-transição de integração e respostas tipadas da Central**
      Auto-transição `INTEGRATION_ERROR` → `INTEGRATION_ERROR` declarada na §7, com
      caminho único de falha; `404` da Central vira resposta tipada, fora do circuito e
      com o corpo bruto na trilha; rejeição com motivo fora do contrato fecha a
      operação como `REJECTED` com o código `UNMAPPED_REJECTION`.
- [x] **2.13 — Confirmação e atualização de conta**
      `CONFIRMADA` → `CONFIRMED` → `COMPLETED` com `account_updated_at`; `REJEITADA` →
      `REJECTED` com o motivo; os dois eventos gravados na mesma transação.
- [x] **2.14 — Consulta de operações e trilha**
      Leitura paginada com filtro por status; eventos em ordem cronológica;
      `404 OPERATION_NOT_FOUND`.
- [x] **2.15 — Recursos REST e tratamento de erros**
      Rotas do `ARCHITECTURE.md` §8 e erro com `code`, `message`, `locale`,
      `timestamp`, `path` e `details`.
- [x] **2.16 — i18n, Swagger e snapshot OpenAPI**
      `Accept-Language` com fallback `pt-BR`; `code` nunca traduzido; contrato gerado
      equivalente a `contracts/consigport-api.yaml`.
- [x] **2.17 — Gate de cobertura do núcleo**
      Domínio e aplicação com ≥ 80% de linhas e de branches; o build falha quando a
      cobertura cai; relatório anexado no CI.
- [x] **2.18 — Fluxo completo com o banco real**
      `CREATED` → `COMPLETED` e `CREATED` → `REJECTED` comprovados com o PostgreSQL real
      e a trilha completa de eventos.

---

## Fase 3 — Frontend RSC: concluída ✅

> Arquivada em [`history/phases/phase-3-finished.md`](./history/phases/phase-3-finished.md).
> Tag [`v0.4.0`](https://github.com/marcelinosandroni/consigport-platform/releases/tag/v0.4.0)
> publicada com as três imagens no GHCR e o staging validado.

### Tasks

- [x] **3.1 — Cliente OpenAPI tipado**
      Tipos gerados de `contracts/consigport-api.yaml`; `openapi-fetch` com base URL por
      ambiente; erro mapeado por `code`.
- [x] **3.2 — Catálogos i18n**
      Catálogos pt-BR/en/es com o mesmo conjunto de chaves; fallback pt-BR; troca de
      idioma persistida; `Accept-Language` enviado à API.
- [x] **3.3 — Primitivas de UI**
      Componentes base fiéis ao design Matrix: tokens de `theme.css`, foco visível,
      contraste AA e variantes sem valores mágicos.
- [x] **3.4 — Fluxo de autorização**
      Server Component renderiza; ilha cliente envia `POST /authorizations`; erro
      localizado; sucesso leva à agenda.
- [x] **3.5 — Agenda e seleção de parcelas**
      Apenas `OPEN` selecionável; total recalculado; estado vazio e `403` tratados.
- [x] **3.6 — Conta de recebimento e envio**
      Validação com Zod; `Idempotency-Key` gerada uma vez por tentativa; `409` e `422`
      exibidos com mensagem do servidor.
- [x] **3.7 — Painel de status com polling**
      TanStack Query com intervalo de 2 s; para em estado terminal; `nextPollAt`
      respeitado; sem ISR.
- [x] **3.8 — Timeline de auditoria**
      Trilha imutável em ordem cronológica: tipo, status anterior e novo, detalhe
      e horário; sem edição nem exclusão.
- [x] **3.9 — Responsividade, acessibilidade e testes finais**
      Breakpoints do `DESIGN.md` §4b; navegação por teclado;
      `prefers-reduced-motion` respeitado; testes de unidade verdes.
- [x] **3.10 — Promoção da release `v0.4.0` e arquivamento da Fase 3**
      `develop` promovido para `staging` e `main` por PR; tag `v0.4.0` criada pelo
      release-please; release no GitHub com o CHANGELOG; imagens no GHCR com
      `v0.4.0`; run de staging verde; fase arquivada em `specs/history/phases/`.

---

## Fase 4 — Qualidade e vitrine: concluída ✅

> Arquivada em [`history/phases/phase-4-finished.md`](./history/phases/phase-4-finished.md).
> A tag `v1.0.0` nasce com o `release-please` na promoção da fase
> (`develop → staging → main`).

### Tasks

- [x] **4.1 — Gates de contrato**
      Spectral sem erro; `oasdiff` compara com a versão de `main` e falha em breaking
      change; snapshot do springdoc comparado ao contrato.
- [x] **4.2 — Testes de propriedade com Schemathesis**
      Schemathesis roda contra o compose; qualquer resposta fora do contrato falha o
      job; relatório anexado.
- [x] **4.3 — E2E com Playwright no CI**
      Suíte E2E no navegador contra a stack completa; relatório publicado.
- [x] **4.4 — Performance com k6**
      Smoke com 5 VUs no PR e load com 50 VUs no nightly e no release; thresholds
      `http_req_failed < 1%` e `p95 < 800 ms`; resumo HTML publicado.
- [x] **4.5 — Segurança e dependências**
      Gitleaks no diff; `npm audit --audit-level=high`; OWASP dependency check no
      backend; Dependabot semanal para Maven, npm e Actions.
- [x] **4.6 — Entrega contínua e release**
      A tag dispara o deploy em staging; a aprovação manual promove a produção;
      as imagens vão com digest fixo; o changelog sai em pt-BR.
- [x] **4.7 — README e vitrine**
      Visão, arquitetura, execução com `docker compose up`, variáveis, fluxo
      demonstrável, decisões, trade-offs e próximos passos; roteiro de demo de 5
      minutos.

## Fase 5 — Experiência de Produto: concluída ✅

> Aprovada pelo responsável em 30/11/2026. O catálogo completo está no
> [`BACKLOG.md`](./BACKLOG.md) (§ Fase 5) e a visão macro no
> [`ROADMAP.md`](./ROADMAP.md) (§ 9).
>
> **Decisão de produto: sem keep-warm.** O despertar do Render free é tratado
> como feature — o front avisa, estima pelo histórico, segue navegável e
> reexecuta a fila. (O job `consigport-keepwarm` foi removido.)

### Estado das tasks

- [x] **5.1** — keep-warm desligado (job e script removidos; doc atualizado)
- [x] **5.2** — estado de despertar no shell (PR #87 mergeado; 258 testes)
- [x] **5.3** — ETA aprendida + progresso (PR #87 mergeado; histórico em localStorage, clamp 15–90 s)
- [x] **5.4** — casca navegável sem backend (PR #87 mergeado; casca < 1 s + ilha hidratante)
- [x] **5.5** — fila de reexecução pós-wake (PR #87 mergeado; reexecuta UMA vez)
- [x] **5.6** — i18n por namespace (PR #84 mergeado; 161 testes)
- [x] **5.7/5.8** — design Stitch aprovado (7 telas; imagens em `docs/design/stitch/`)
- [x] **5.9/5.10** — home + stepper (PR #93 mergeado; CTA único + stepper de 4 etapas)
- [x] **5.11** — agenda (PR #92 mergeado; tabela do design aprovado)
- [x] **5.12** — portabilidade (PR #89 mergeado; confirmação + recusas nomeadas)
- [x] **5.13/5.14** — operações + auditoria (PR #88 mergeado; painel vivo + trilha legível)
- [x] **5.15** — E2E completo (PR #86 mergeado; 60 testes × 3 projetos)
- [x] **5.16** — staging sob demanda (PR #90 mergeado; ciclo up/down por comando)

Todas as tasks `[x]`. Correção de campo incluída: PR #95 — o replay do opt-in
replica o consentimento na Central de novo (a Central livre não é durável;
sem isso a demo quebrava com 403 após cada cold start). O fechamento formal
com tag e histórico está em
[`history/phases/phase-5-finished.md`](./history/phases/phase-5-finished.md).

### Ondas de execução (git worktrees + subagentes)

| Onda | Tasks | Paralelismo | Estimativa |
|---|---|---|---|
| W0 | leitura: 2 shards (componentes; e2e + regras) + infra de worktrees | 2 filhos | 25 min |
| W1 | 5.1 doc · corrente 5.2→5.3→5.4→5.5 (loop único) · 5.6 i18n | 1 filho (corrente) + 1 filho (i18n) | ~2 h |
| W2 | Stitch 5.7 design system → 5.8 telas — **imagens no chat, aprovação antes do código** | orquestrador | ~2 h 10 |
| W3 | UI 5.9 home · 5.10 stepper · 5.11 agenda · 5.12 portabilidade · 5.13 operações · 5.14 auditoria | 4 filhos em worktrees disjuntos | ~1 h 30 |
| W4 | 5.15 E2E completo · 5.16 staging sob demanda | 2 filhos | ~1 h 30 |
| W5 | integração, veredito, evidências, release `v1.1.0` | orquestrador | ~45 min |

Sequencial ≈ 11 h; em ondas ≈ **7 h de relógio**, com 4 pontos de parada para
aprovação (plano → design system → telas → homologação).

### Regras da fase

- Imagem aprovada **antes** do código; uma task `[-]` por vez (a em integração).
- Worktree por tarefa em `~/consigport-worktrees/<task>`, branch `feat/05x-*`,
  PR para `develop`; gates determinísticos (typecheck/lint/test) antes do merge.
- Evidência colada com contagem real antes de `[x]`; nunca `test.skip`.
- Fan-out só em galhos independentes e read-heavy; passos dependentes ficam em
  um loop (doutrina `subagent-orchestration`).

### Como usar este arquivo

1. Copie a próxima task do [`BACKLOG.md`](./BACKLOG.md) para cá, com o ID e o objetivo.
2. Marque `[-]` **antes** de começar e crie a branch da task.
3. Marque `[x]` **depois** de colar a saída verde dos comandos.
4. Ao fechar a fase, arquive em `specs/history/phases/` e crie a tag.

---

## Fase 6 — Reestruturação de módulos e fluxo develop → DEV: concluída ✅

> Executada em 07/12/2026 na branch `develop`, a pedido do responsável.

### Tasks

- [x] **6.1 — Módulos na estrutura pedida**
      `frontend/` (app ConsigPort) e `backend/` restaurados; `central-convenios-mock-api/`
      e `central-convenios-mock-web/` (painel) separados; compose, Dockerfiles, pnpm e
      scripts alinhados.
- [x] **6.2 — CI alinhado à estrutura**
      `-pl central-convenios-mock-api`, jobs `mock-web` e `e2e-mock-web`, `pnpm --dir`,
      contrato `EditarParcela` no `central-api.yaml`, MSW 3 e TypeScript 5.9.
- [x] **6.3 — E2E dos quatro módulos**
      Backend e mock no `verify`; frontend e painel no lint/typecheck/unit/build;
      Playwright do painel e suíte completa do ConsigPort contra a stack real.
- [x] **6.4 — Fluxo `develop` → DEV e release manual**
      `cd-staging.yml` removido, `staging` fora do CI, `cd-develop.yml` e
      `compose.dev.yaml` criados, `cd-production` só por dispatch; agentes atuam
      apenas na `develop` e `main` só recebe release com pedido explícito do owner.

---

## Fase 7 — Fechamento do develop: planejada (fila)

> Nada em voo: a `develop` tem 10 commits (Fases 5 e 6 + lote de 17/12) sem push e sem
> CI. O catálogo das tasks está em [`BACKLOG.md`](./BACKLOG.md) (§ Fase 7).

- [x] **7.1** — push do `develop` e CI verde nos quatro módulos (PR #136 mergeado)
- [x] **7.2** — suíte E2E completa (3 projetos) no CI (183 testes verdes em `develop`)
- [x] **7.3** — cobrir o Payroll Hub v2 com testes de comportamento (18 testes novos; 29 no total)
- [x] **7.4** — documentar o stack local com aliases (`docs/process/LOCAL-STACK.md`)
- [ ] **7.5** — deploy DEV e smoke em `consigport.dev` — **bloqueada no owner:** o CD
      Develop publica as 4 imagens (`success`) e o job de deploy está endurecido
      (secrets por `env:`, chave do host fixável, probes que derrubam o job, checagem
      da imagem em execução) e com runbook em `docs/process/DEPLOY.md`; falta criar
      `DEV_DEPLOY_ENABLED=true` + `EC2_HOST`/`EC2_USER`/`EC2_SSH_KEY` (e o opcional
      `EC2_SSH_HOST_KEY`) no repositório
- [ ] **7.6** — release `v1.1.0` (só com pedido do owner)
- [x] **7.7** — decidir o destino dos artefatos pesados (`SDD/docs/PLANNING.md`)
- [x] **7.8** — reconciliar `ROADMAP.md`/`BACKLOG.md` com o estado real
- [x] **7.9** — janela do mock determinística num só lugar (`application-e2e.yml`)
- [x] **7.10** — evidência do lote de 17/12 em `SDD/docs/EVIDENCE.md`

---

## 📋 Checklist de entrega (colar ao fim de cada task)

```markdown
**Evidência:**
- `node scripts/check-specs.mjs` → exit 0
- `node SDD/SKILLS/check-docs/check-docs.mjs` → exit 0
- (comando da task) → exit 0

**Arquivos tocados:** (lista, no máximo 5)
**Commit:** `type(scope): descrição. (Agent: OpenCode - MiniMax-M3.1-Flash)`
```

Gate completo e o que cada comando prova: [`../../docs/quality/GATES.md`](../../docs/quality/GATES.md).
