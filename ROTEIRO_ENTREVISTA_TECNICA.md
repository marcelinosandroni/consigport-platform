# Roteiro de Decisões Técnicas — ConsigPort
## Para Apresentação em Entrevista Técnica (Case Senior)

---

## 1. Visão Geral do Projeto

**O que é:** Plataforma full-stack de portabilidade de convênios de desconto em folha. O ConsigPort atua como credor cessionário, orquestrando a captura de opt-in, consulta de agenda de descontos, solicitação de portabilidade com integridade HMAC, acompanhamento assíncrono via polling e trilha de auditoria append-only imutável.

**Stack:** Java 21 + Spring Boot 3.5 (backend hexagonal), React 19.2 + Vite RSC + Tailwind 4 (frontend), PostgreSQL 16, OpenAPI 3.1, Docker Compose, CI/CD GitHub Actions.

**Entregáveis:** 4 módulos em rede bridge isolada — `backend` (8080), `frontend` (5173), `central-convenios-mock-api` (8081), `postgres` (5432). Contrato OpenAPI como fonte da verdade. Mock stateful da Central em módulo Java separado.

---

## 2. Decisões Arquiteturais Fundamentais

### 2.1 Arquitetura Hexagonal + DDD Tático + ACL (ADR-0001)

**Decisão:** Backend em Arquitetura Hexagonal estrita com Domain-Driven Design tático. Quatro bounded contexts: `authorization`, `agenda`, `portability`, `audit`. Agregado raiz `PortabilityOperation` concentra invariantes e máquina de estados. Camada Anti-Corrupção (ACL) traduz contrato externo PT ↔ domínio EN. Mock da Central isolado em módulo próprio sem compartilhar código.

**Por que não MVC / Transaction Script?**
- Invariantes de parcela, total e transição de estado ficariam espalhadas em serviços anêmicos
- Difícil testar sem banco, sem isolamento de domínio
- Acoplamento forte entre regras de negócio e framework

**Por que não módulo compartilhado backend ↔ mock?**
- Acoplaria produto e simulador; mudança no core quebraria o "terceiro" e esconderia erros de contrato
- O mock **deve** representar um sistema de terceiro real

**Trade-off aceito:** Mapeamento manual na ACL gera mais linhas que MapStruct, mas é deliberado e explícito. Duplicação pequena de DTOs no mock.

**Validação:** ArchUnit impede importações proibidas (domínio sem Spring/JPA/HTTP). Testes de unidade do agregado sem mocks de framework. Teste de contrato comparando `openapi/central-api.yaml` com `contracts/central-api.yaml`.

---

### 2.2 Integridade HMAC-SHA256 + Idempotência Estrita (ADR-0002)

**Decisão:** 
- **HMAC-SHA256** no canonical string: `METHOD\nPATH_WITH_QUERY\nTIMESTAMP\nSHA256_HEX(body)`. Header `X-Timestamp` (epoch UTC), `X-Signature` (hex lowercase). Tolerância ±300s. Segredo único por ambiente (`HMAC_SECRET`). Vetor de teste compartilhado em `contracts/hmac-vector.json`.
- **Idempotência:** `POST /portability-operations` exige `Idempotency-Key` UUID. Constraint `UNIQUE` no banco em `portability_operations.idempotency_key`. Mesma chave + mesmo payload → `202` replay com `Idempotent-Replay: true`. Mesma chave + payload diferente → `409 IDEMPOTENCY_CONFLICT`. Worker reenvia à Central com a mesma chave.

**Por que não mTLS / JWT / apenas rede interna?**
- mTLS exige PKI/keystore — custo desproporcional
- JWT resolve autenticação, não integridade de corpo + path; expiração/revogação trazem complexidade
- Rede interna não prova integridade e não atende ao edital
- Deduplicação em memória perde estado no restart e não protege concorrência entre instâncias
- Chave derivada do payload bloquearia reenvio legítimo com dado corrigido

**Trade-off aceito:** Relógios precisam sincronizados (±300s). Payload precisa canonicalização (JSON ordenado). Cliente da API precisa gerar/reutilizar a chave.

**Validação:** Testes reproduzem `contracts/hmac-vector.json`. Teste de concorrência: duas chamadas simultâneas com mesma chave criam uma operação. Teste: payload divergente retorna `409`. Teste do worker: todos retries usam a mesma chave.

---

### 2.3 Assincronismo, Polling com Backoff + Trilha Imutável (ADR-0003)

**Decisão:**
- **Protocolo:** `POST` → `202 Accepted` com protocolo. Operação `CREATED` → `PENDING` na mesma transação (grava protocolo + evento). Worker agendado (`fixedDelay` 2s, lote 20) busca `PENDING`/`INTEGRATION_ERROR` com `next_poll_at <= now()`.
- **Estados:** `204` + `Retry-After` → evento `POLL_ATTEMPT` + novo `next_poll_at`; `200 CONFIRMADA` → `CONFIRMED` + atualização conta + `COMPLETED` (eventos `OPERATION_CONFIRMED`, `ACCOUNT_UPDATED`, `OPERATION_COMPLETED`, com `account_updated_at`); `200 REJEITADA` → `REJECTED` com motivo. Sem protocolo → reenvio com mesma `Idempotency-Key`. Falha persistente → `INTEGRATION_ERROR` com backoff exponencial até 60s (estado retomável, nunca terminal). `404` da Central → resposta tipada, fora do circuito, corpo bruto na trilha. Rejeição com motivo não declarado → `REJECTED` com código `UNMAPPED_REJECTION`.
- **Resiliência:** Timeout 2s/3s, retry 3x (500ms ×2 + jitter 0.5), circuit breaker (janela 10, falha 50%, aberto 10s, half-open 3), 5 falhas → `INTEGRATION_ERROR`.
- **Trilha imutável em 3 níveis:** Domínio (`OperationEvent` sem setters, apenas factory methods), Repositório (porta só `append` + consultas, sem update/delete), Banco (trigger `BEFORE UPDATE OR DELETE` que levanta exceção).

**Por que não Webhook / Fila / Long Polling / Status mutável / Polling no front?**
- Webhook: contrato do edital é polling; inventar webhook muda o enunciado
- Fila (RabbitMQ/SQS): infraestrutura extra sem necessidade; worker agendado resolve o volume
- Long polling: prende conexão e thread; frágil em proxy; difícil testar
- Status mutável sem eventos: perde prova de auditoria; permite reescrever passado
- Polling no front na Central: front conheceria contrato PT e assinatura; vazaria ACL para o cliente

**Trade-off aceito:** Latência mínima ~2s entre confirmação e UI. Polling gera carga periódica. Worker em instância única é trade-off de escala (mitigado com índice composto em `next_poll_at`, `@Version` otimista, migração para lock distribuído no backlog).

**Validação:** Testes com relógio controlado cobrindo 204, confirmação, rejeição, falha, retomada. Teste da auto-transição `INTEGRATION_ERROR` → `INTEGRATION_ERROR`. Teste do 404 da Central: resposta tipada, fora do circuito, corpo bruto na trilha. Teste de rejeição motivo não declarado: `UNMAPPED_REJECTION`. Teste de rollback entre confirmação e atualização conta. Teste que tenta UPDATE/DELETE em `operation_events` e espera exceção. Teste de ordem cronológica da timeline.

---

### 2.4 Contrato OpenAPI First + Versionamento + i18n (ADR-0004)

**Decisão:**
- **Contrato primeiro:** `contracts/consigport-api.yaml` e `contracts/central-api.yaml` versionados = fonte da verdade. Backend gera `/v3/api-docs` com springdoc; CI compara com snapshot. `oasdiff` compara branch vs `main` e falha em breaking change. `spectral` valida estilo/completude. `schemathesis` exercita API real. Cliente TypeScript gerado com `openapi-typescript` — ninguém escreve tipo de resposta à mão.
- **Versionamento:** API pública `/api/v1`; evolução compatível em `v1`, quebra em `v2`. API da Central **sem prefixo de versão** (contrato externo do edital). Produto segue SemVer via `release-please`.
- **i18n:** API padrão `pt-BR`, suporta `en`/`es` via `Accept-Language`. Frontend igual. Central externa só `pt-BR`. Docs do projeto em `pt-BR` (decisão explícita). Código, domínio, commits, logs em inglês. Código de erro estável em inglês (`IDEMPOTENCY_CONFLICT`); message localizada com fallback `pt-BR`. UI usa `code` como chave estável.

**Por que não code-first / GraphQL / contrato Central em inglês / mensagens só pt-BR / traduzir códigos?**
- Code-first: contrato deixa de ser revisável antes da impl; drift só em produção
- GraphQL: desafio pede REST; camada extra sem requisito
- Contrato Central em inglês: quebraria fidelidade ao edital e exercício de ACL
- Mensagens só pt-BR: desafio pede i18n; en/es são baratos
- Traduzir códigos: quebraria clientes e logs; código é contrato, message é apresentação

**Validação:** Job `contracts`: Spectral, oasdiff, comparação springdoc×snapshot. Schemathesis contra compose. Teste de negociação de locale (3 idiomas). `npm run typecheck` prova que tipos gerados compilam.

---

### 2.5 Frontend RSC sem Next.js + Design Matrix Dark-Only (ADR-0005)

**Decisão:**
- **Base:** React 19.2 + Vite 7 + `@vitejs/plugin-rsc` (template oficial), TS estrito, Tailwind 4, shadcn/ui/Radix. TanStack Query apenas em ilhas cliente (polling). `openapi-fetch` com tipos gerados. Fontes self-hosted via `@fontsource` (Manrope, JetBrains Mono, Playfair Display).
- **Modelo de renderização:**
  - Shell/páginas estáticas → SSG no build
  - Páginas com dado de operação → Streaming SSR sob demanda
  - Formulários/polling → Ilhas cliente com hidratação seletiva
  - Server Components por padrão; `use client` só em folhas interativas
  - **Sem ISR** — dado transacional nunca servido de cache de página
- **Design:** Dark-only, tokens de `SDD/themes/matrix/tokens.css` copiados para `frontend/src/theme.css`. Tipografia, espaçamento, raios, estados no `DESIGN.md`. Responsivo, foco visível, contraste AA, `prefers-reduced-motion`.

**Por que não Next.js / SPA pura / Remix / ISR / CDN fonts / Redux/Zustand?**
- Next.js: proibido pelo requisito; traria App Router, cache, deployment próprios
- SPA pura: perde RSC/streaming; primeira pintura dependeria de JS
- Remix: também embute modelo de servidor que o requisito exclui
- ISR: serviria status velho em fluxo transacional
- CDN fonts: viola self-hosted; dependência externa em runtime
- Redux/Zustand: duplicaria cache; TanStack Query resolve polling

**Trade-off aceito:** RSC em Vite é fronteira móvel (pode exigir ajustes entre versões). RSC manual custa mais que App Router. Streaming SSR exige cuidado com erros/fallback. Mitigação: versão do template congelada no `package-lock.json`, shell estático entregue antes das rotas dinâmicas, testes de componente e E2E cobrem fluxo real.

**Validação:** Build + typecheck no CI. E2E Playwright cobrindo caminho feliz, rejeição, idempotência. Teste de polling com timers falsos parando em estado terminal. Inspeção de responsividade nos breakpoints do `DESIGN.md`.

---

### 2.6 Gitflow, CI/CD, Docker, Performance (ADR-0006)

**Decisão:**
- **Branches:** `main` (produção, protegida, recebe de `staging`), `staging` (homologação, recebe `develop`), `develop` (integração, recebe tasks), `feat/*`, `fix/*`, `chore/*`, `docs/*` (vida curta). Nenhum commit direto em protegidas. Merge por squash, histórico linear. Proteção via `gh api`.
- **Commits/Versão:** Conventional Commits em inglês com par agente/modelo da sessão real. SemVer com tag por fase. `release-please` gera changelog + tag.
- **CI/CD:** GitHub Actions, jobs paralelos (`docs`, `backend`, `mock`, `frontend`, `contracts`, `e2e`, `k6-smoke`, `security`). Tudo em Docker; `docker compose up` sobe tudo. Imagens no GHCR com tag SemVer + `latest`. Staging por tag; produção com aprovação manual. Segredos só em GitHub Secrets.
- **Performance:** k6 (não Gatling/JMeter). `smoke.js` 5 VUs no PR; `load.js` 50 VUs no nightly/release. Limites: `http_req_failed < 1%`, `p95 < 800ms`. E2E e performance **só no CI** — localmente só unidade/integração/build.

**Por que não trunk-based / GitLab CI / Jenkins / Gatling/JMeter / E2E local / deploy push main?**
- Trunk-based: menos cerimônia, mas edital/avaliação valorizam fluxo explícito
- GitLab CI: repo no GitHub; Actions reduz atrito
- Jenkins: infra extra para projeto individual
- Gatling/JMeter: JVM/XML/relatórios pesados; k6 cobre com menos atrito
- E2E local: lento, dependente de compose; CI é ambiente reprodutível
- Deploy push main: sem portão humano; risco de publicar quebrado

**Validação:** PR só entra com todos jobs verdes + revisão. `docker compose config -q` no job docs/backend. Tag de teste gera release + deploy staging. Resumo k6 anexado ao run com thresholds verdes.

---

## 3. Governança de IA — Protocolo SDD (AI Harness)

**Decisão:** Spec-Driven Development aplicado a agentes. Contexto em 3 Tiers (detalhado no `AGENTS.md`):
- Tier 1: Regras globais (sempre)
- Tier 2: Stack/project docs (quando relevante)
- Tier 3: Task context (só na task)

**Visão geral:** `docs/ai-harness/HARNESS_OVERVIEW.md`. Diário de sessões/modelos: `docs/ai-harness/AI_USAGE_LOG.md`. Registro de evidências: `SDD/docs/EVIDENCE.md`.

**Por que:** Agentes falham por 3 razões: (1) muito contexto → concluem nada, (2) sem critério de parada → inventam arquitetura, (3) sem memória de processo → não sabem que estão no meio de uma task. SDD resolve: spec vira sistema nervoso, agente só precisa saber *onde olhar agora*.

---

## 4. Matriz de Rastreabilidade Interativa

**Entregável:** HTML/CSS standalone em `docs/architecture/traceability-matrix.html`. Correlaciona todos os requisitos do desafio técnico com:
- Regras de negócio
- ADRs
- Módulos
- Critérios de teste

**Features:** Filtro textual tempo real, segmentação RF/RNF/REST, diagramas SVG nativo + Mermaid das camadas hexagonais e fluxos. Documentação markdown em `docs/architecture/ARCHITECTURE_AND_TRACEABILITY.md`.

---

## 5. Quality Gates — 11 Checks no CI (Todo PR)

| Check | Ferramenta | O que valida |
|---|---|---|
| Contratos | Spectral + oasdiff | Estilo, completude, breaking changes |
| Contrato dinâmico | Schemathesis | API real vs contrato |
| Arquitetura | ArchUnit | Isolamento domínio, hexagonal |
| Cobertura | JaCoCo | ≥ 80% |
| E2E | Playwright | Caminho feliz, rejeição, idempotência |
| Performance | k6 | `http_req_failed < 1%`, `p95 < 800ms` |
| Segurança | Gitleaks (diff), npm audit, Trivy, OWASP DepCheck | Segredos, CVEs, deps vulneráveis |
| Docs | check-docs.mjs | Links relativos, documentação |
| Specs | check-specs.mjs | Regras SDD |
| Arquitetura | check-architecture.mjs | Desenhos, arquitetura |
| Release | release-please | Changelog, tag, release |

**Política:** PR só entra com todos verdes + 1 revisão. `docker compose config -q` valida compose antes de subir.

---

## 6. Trade-offs Resumo (Para Discussão na Entrevista)

| Decisão | Ganho | Custo | Mitigação |
|---|---|---|---|
| Hexagonal + ACL | Trocar Central/banco sem tocar domínio; vocabulário não vaza | Mais código/indireção | ArchUnit + testes de mapeamento |
| Contrato primeiro | Front/testes compartilham verdade; breaking detectado no PR | Duas fontes sincronizadas (springdoc + snapshot) | Snapshot atualizado por script; baseline `origin/main` |
| Assíncrono polling | API responde `202` já; Central não precisa callback | Latência ~2s; carga periódica; worker single-instance | Índice composto + `@Version`; lock distribuído no backlog |
| Idempotência constraint banco | Garantia final do banco; nenhum duplo clique/ retry duplica | Chave gerada antes do envio; constraint ocupa espaço | Cliente gera chave; teste concorrência |
| Trilha append-only trigger SQL | Histórico não violável — nem por bug da app | Evento errado não corrige; só compensa | Factory methods + trigger BEFORE UPDATE/DELETE |
| Mock Central módulo Java | Backend nunca testado contra real; simulação reproduzível | Dois contratos + camada tradução | Contrato próprio em PT; oasdiff valida |
| RSC Vite sem Next.js | Controle build; sem runtime Next; RSC oficial | Fronteira móvel; mais config manual | Template congelado no lockfile; shell estático primeiro |
| Deploy por digest (não tag) | Tag = versão; digest = conteúdo; republicação não muda stack | Passo extra resolver digest; rollback republica tag | Script automatizado no CI |
| Trivy como gate CVE Java | Roda sem credencial; sem ~20GB NVD | Dependency-Check precisa `NVD_API_KEY`/`OSSINDEX_TOKEN` | Credencial no backlog (IDEIA-001) |
| Segurança no diff do PR | Portão barato/rápido; roda em todo PR | Segredo pré-Gitleaks só pego se arquivo tocado de novo | Gitleaks no CI + pre-commit local |

---

## 7. Próximos Passos (Backlog Vivo)

1. **Credencial OWASP Dependency-Check** — `NVD_API_KEY` ou `OSSINDEX_TOKEN` (sem elas o check de Java não roda; gate CVE só Trivy)
2. **Host persistente staging/produção** — hoje deploy roda no runner GitHub (efêmero); aprovação/digest/compose já são de produção; falta o host
3. **Alinhar contrato com respostas reais** — `400 VALIDATION_ERROR`, `403 AUTHORIZATION_REQUIRED`, `503 CENTRAL_UNAVAILABLE`; `page` sem `maximum`; `installmentIds` sem `maxLength`; `500` por Content-Type malformado
4. **Escalar worker polling** — 20 ops/2s contra ~16 criações/s: fila cresce; falta lock distribuído
5. **Ligar Central real** — `CENTRAL_BASE_URL`, credenciamento, segredo HMAC real; mock sai da stack
6. **Injetar `VITE_API_BASE_URL` no build staging/produção** — bundle embute `localhost:8080`
7. **Religar fuzzing Schemathesis** — desligado até contrato alinhar (item 3)
8. **Atualizar deps frontend** — React 19.3, i18next 27, openapi-fetch 0.17, TypeScript 7 (Dependabot abre PRs contra `develop`)

---

## 8. Como Apresentar na Entrevista (Estrutura Sugerida)

### Abertura (2 min)
> "O ConsigPort é uma plataforma de portabilidade de convênios consignados. Resolvi o problema com arquitetura hexagonal, DDD tático, ACL para isolar contrato externo em português, assincronismo com polling resiliente e trilha de auditoria imutável. Todo o processo é provado por 11 quality gates no CI."

### Decisões Principais (10-12 min)
1. **Arquitetura & DDD** — por que hexagonal, bounded contexts, agregado raiz, ACL
2. **Integridade & Idempotência** — HMAC canonical, tolerância timestamp, constraint UNIQUE no banco
3. **Assincronismo & Auditoria** — 202 Accepted, worker com backoff, estados terminais, trilha imutável em 3 níveis
4. **Contrato First & i18n** — OpenAPI fonte da verdade, oasdiff, Spectral, Schemathesis, versionamento, códigos de erro estáveis
5. **Frontend RSC sem Next.js** — Vite RSC, streaming SSR, ilhas cliente, design Matrix dark-only, sem ISR
6. **Processo & CI/CD** — Gitflow, conventional commits, release-please, Docker, k6, deploy por digest, aprovação manual

### Trade-offs & Lições (5 min)
- Escolhas deliberadas com custos conhecidos
- Onde a complexidade valeu a pena (ACL, trilha imutável, contrato first)
- Onde aceitamos dívida técnica consciente (worker single-instance, mock separado)
- Como valido cada decisão (testes, ArchUnit, CI gates)

### Encerramento (2 min)
> "O projeto está pronto para produção com Central real — basta trocar `CENTRAL_BASE_URL` e o segredo HMAC. O mock sai da stack, o resto permanece. A arquitetura suporta escala horizontal do worker via lock distribuído, e o CI garante que nenhuma regressão entre silenciosamente."

---

## 9. Artefatos para Mostrar (Se Pedirem)

| Artefato | Onde está | O que demonstra |
|---|---|---|
| ADRs (6) | `docs/adr/` | Decisões documentadas com contexto, alternativas, consequências |
| Matriz rastreabilidade | `docs/architecture/traceability-matrix.html` | Requisitos ↔ regras ↔ ADRs ↔ módulos ↔ testes |
| Quality Gates | `docs/quality/GATES.md` + CI YAML | 11 checks automatizados |
| CI/CD workflows | `.github/workflows/` | Pipeline completo paralelo |
| Contratos OpenAPI | `contracts/*.yaml` | Fonte da verdade versionada |
| Testes ArchUnit | `backend/src/test/.../HexagonalArchitectureTest.java` | Validação arquitetural |
| Mock Central | `central-convenios-mock-api/` | Simulador stateful com contrato PT |
| AI Harness | `docs/ai-harness/` | Governança de IA auditável |

---

**Dica final:** Se perguntarem "por que não X?", responda com a tabela de trade-offs — mostra que você considerou alternativas e escolheu conscientemente. Nível senior = decisões com trade-offs explícitos, não "porque é melhor".

---

*Documento gerado em 02/12/2026 para preparação de entrevista técnica. Baseado no estado atual do repositório `consigport-platform` (commit `cfda7ee`).*
