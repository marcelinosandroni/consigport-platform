# Portões de Qualidade (Quality Gates) — ConsigPort

> Critérios objetivos e automatizados que governam a aceitação de código, documentação e releases no ConsigPort.
> Referências: [`../../SDD/APP-STACK.md`](../../SDD/APP-STACK.md), [`../../SDD/ARCHITECTURE.md`](../../SDD/ARCHITECTURE.md), [`../../SDD/specs/PLAN.md`](../../SDD/specs/PLAN.md) e [ADR-0006](../adr/0006-gitflow-ci-cd-docker-e-performance.md).

---

## 1. Visão Geral e Filosofia

O ConsigPort adota uma política rigorosa de **Portões de Qualidade** para assegurar que nenhuma regressão de contrato, quebra arquitetural, degradação de performance ou violação de integridade chegue aos ambientes de integração/DEV (`develop`) ou produção (`main`).

### Princípios Norteadores:
1. **Verificação Automatizada Antecipada:** Falhas devem ser capturadas no estágio mais barato (localmente via lint/testes unitários ou no PR via CI).
2. **Separação Local vs. CI:** Testes unitários e linters rodam na máquina local. Testes ponta a ponta (E2E com Playwright), testes de carga (k6) e varreduras de segurança rodam **exclusivamente no CI/CD** sobre o ambiente instanciado em Docker Compose.
3. **Contrato Primeiro (Schema-First):** Mudanças em endpoints exigem alteração prévia do contrato OpenAPI; quebras incompatíveis (*breaking changes*) bloqueiam o pipeline.
4. **Arquitetura Imutável:** Regras de arquitetura hexagonal e isolamento de domínio são fiscalizadas em tempo de compilação/teste via ArchUnit.

---

## 2. Matriz de Execução dos Gates

| Portão | Escopo | Job no CI | Execução Local | CI no PR (`develop`/`main`) | Nightly (Cron) |
|---|---|---|:---:|:---:|:---:|
| **Docs & Links** | Markdown, links relativos, integridade SDD | `docs` | ✅ | ✅ | — |
| **AI Usage Log** | Estrutura das sessões e atualização no PR | `docs` | ✅ | ✅ | — |
| **Design Tokens** | Cópia verbatim de `themes/matrix/tokens.css` | `docs` | ✅ | ✅ | — |
| **Backend Lint** | Spotless (formatação Java) | `backend` | ✅ | ✅ | — |
| **Backend Unit & Arch** | JUnit 5 + AssertJ + ArchUnit | `backend` | ✅ | ✅ | — |
| **Backend Integration** | Testcontainers (PostgreSQL 16) + JaCoCo | `backend` | ✅ | ✅ | — |
| **Mock Unit** | JUnit 5 da Central simulada | `mock` | ✅ | ✅ | — |
| **Contratos OpenAPI** | Spectral + HMAC + oasdiff (breaking change contra `main`) + documento publicado | `contracts` e `smoke` | ✅ | ✅ | ✅ (contra `main`) |
| **Frontend Checks** | ESLint + TypeScript (`tsc`) + Vitest + Build | `frontend` | ✅ | ✅ | — |
| **Mock Web Checks** | ESLint + TypeScript (`tsc`) + Vitest + Build (painel) | `mock-web` | ✅ | ✅ | — |
| **Docker Compose** | Validação sintática e compose config | `compose` | ✅ | ✅ | — |
| **Stack Smoke** | Backend e mock contra PostgreSQL 16 | `smoke` | ❌ | ✅ | — |
| **E2E Smoke** | Playwright do ConsigPort contra o build de produção e a stack real | `e2e` | ✅ | ✅ (quando a suíte existe) | ✅ |
| **E2E Painel** | Playwright do painel do mock contra o mock real | `e2e-mock-web` | ✅ | ✅ (quando a suíte existe) | — |
| **Performance Smoke** | k6 smoke test (5 VUs, 30 s, thresholds do ADR-0006) | `k6-smoke` | ✅ | ✅ (quando o script existe) | — |
| **Performance Load** | k6 load test (50 VUs, 3 min) + relatório HTML | `k6-load` | ✅ | — | ✅ (nightly e release) |
| **Contrato Dinâmico** | Schemathesis (property-based) contra a API em execução | `contracts` e `schemathesis` | ✅ | ✅ | ✅ |
| **Segurança** | Gitleaks (diff) + `pnpm audit` + Trivy (fs e imagens) + OWASP Dependency-Check | `security` | ✅ | ✅ | ✅ |
| **Dependências** | Dependabot semanal para Maven, npm e GitHub Actions (PRs contra `develop`) | — | — | ✅ | ✅ |
| **Release** | release-please: PR de release, CHANGELOG e tag `vX.Y.Z` | `release-please` | ❌ | — | ✅ (push em `main`) | — |
| **Imagens GHCR** | Build e push das imagens de release (tag SemVer + `latest`) | `publish-images` | ❌ | — | ✅ (tag) | — |
| **Deploy de DEV** | Imagens `sha-<short>` e stack `compose.dev.yaml` na VM, com quatro healthchecks | `cd-develop` | ❌ | — | — | — |
| **Deploy de produção** | Stack por digest, `workflow_dispatch` + aprovação manual do ambiente `production` | `cd-production` | ❌ | — | — | — |

> Os jobs `e2e`, `k6-smoke`, `k6-load`, `schemathesis` e `security-images` ficam
> condicionados à existência da suíte no commit: eles acendem sozinhos quando o
> artefato chega, em vez de fingir um verde que não existe. O portão do contrato
> dinâmico roda no job `contracts` de todo PR e também no nightly, com a mesma
> configuração — [`tests/contract/schemathesis.toml`](../../tests/contract/schemathesis.toml).

---

## 3. Detalhamento de Cada Portão

### 3.1. Portão de Documentação, Especificação (SDD) e Arquitetura
- **Workflow:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), job `docs`.
- **Comandos:**
  ```bash
  node SDD/SKILLS/check-docs/check-docs.mjs .
  node scripts/check-specs.mjs
  node scripts/check-architecture.mjs
  node scripts/check-theme-tokens.mjs
  node scripts/check-ai-log.mjs
  ```
- **Critérios de Aceite:**
  - Zero links relativos quebrados em toda a árvore Markdown (`check-docs`).
  - Exatamente **uma** tarefa marcada como em andamento `[-]` no [`../../SDD/specs/PLAN.md`](../../SDD/specs/PLAN.md).
  - Presença de todos os documentos obrigatórios do SDD Tier 1 e Tier 2.
  - Desenhos de arquitetura validados (SVGs nativos, blocos Mermaid suportados, camadas hexagonais e matriz de rastreabilidade).
  - `frontend/src/theme.css` idêntico a `SDD/themes/matrix/tokens.css` (`check-theme-tokens`).
  - Registro de evidência em [`../../SDD/docs/EVIDENCE.md`](../../SDD/docs/EVIDENCE.md) para tarefas finalizadas.
  - [`../ai-harness/AI_USAGE_LOG.md`](../ai-harness/AI_USAGE_LOG.md) com sessões numeradas, campos obrigatórios e cronologia; no PR, log alterado e ao menos uma sessão nova quando houver mudança de trabalho.

---

### 3.2. Portão de Backend (Java 21 / Spring Boot 3.5.x)
- **Comandos:**
  ```bash
  ./mvnw -q spotless:check
  ./mvnw clean verify
  ```
- **Critérios de Aceite:**
  - **Formatação:** Código 100% conforme o padrão Spotless (Google Java Format).
  - **Arquitetura (ArchUnit):**
    - Pacote `domain` não referencia Spring, Hibernate, JPA ou bibliotecas de terceiros.
    - Pacote `application` conhece apenas `domain`.
    - Pacotes de adaptadores (`adapters.in`, `adapters.out`) dependem apenas de portas da aplicação/domínio.
    - A Camada Anticorrupção (`adapters.out.central.acl`) isola completamente o vocabulário em português da Central.
    - Ausência total de ciclos de dependência de pacotes.
  - **Cobertura de Testes (JaCoCo):**
    - Mínimo de 80% de cobertura de linhas e branches no domínio e casos de uso de aplicação.
  - **Integração:**
    - Repositórios e migrações Flyway validados com PostgreSQL 16 via Testcontainers.

---

### 3.3. Portão de Contratos de API (OpenAPI 3.1)
- **Workflow:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), job `contracts` (e `contract-drift` no nightly, comparando com `main`).
- **Comandos:**
  ```bash
  npx --yes @stoplight/spectral-cli@6 lint contracts/consigport-api.yaml contracts/central-api.yaml --fail-severity=warn
  node scripts/hmac-vector.mjs
  node scripts/check-contract-drift.mjs --base main
  node scripts/check-contract-drift.mjs --self-test
  node scripts/check-contract-drift.mjs --document tests/contracts/springdoc-consigport.json
  ```
  E, no job `smoke`, com o backend em execução:
  ```bash
  node scripts/check-contract-drift.mjs \
    --live http://localhost:8080/v3/api-docs \
    --snapshot tests/contracts/springdoc-consigport.json
  ```
- **O que o script [`check-contract-drift.mjs`](../../scripts/check-contract-drift.mjs) faz:**
  - `--base <ref>`: extrai o contrato da ref (`main`, por padrão) e roda
    `oasdiff breaking <baseline> <contrato> --fail-on ERR` nos dois contratos.
  - `--self-test`: prova que o portão está armado — o par de fixtures com a resposta
    removida **tem** de falhar, e o fixture comparado com ele mesmo **tem** de passar.
    Um portão que nunca falha não é portão.
  - `--document <path>`: compara o documento OpenAPI armazenado com o contrato
    versionado (rotas, métodos, `operationId`, parâmetros, corpo da requisição e
    status das respostas).
  - `--live <url>`: compara o documento publicado pelo backend em execução com o
    contrato versionado e com o snapshot armazenado.
- **Critérios de Aceite:**
  - Contratos `contracts/consigport-api.yaml` e `contracts/central-api.yaml` válidos e sem erros no linter Spectral.
  - Ausência de breaking changes em relação ao contrato de `main`; a primeira introdução
    do contrato é aceita e o diff é pulado com aviso no log do workflow (`oasdiff`).
  - Coerência estrita entre endpoints expostos pelo Springdoc (`/v3/api-docs`) e o contrato versionado.
  - O portão armado: as fixtures da task 4.1 provam que uma resposta removida falha a comparação.
  - Vetor de assinatura HMAC validado deterministicamente contra `contracts/hmac-vector.json`.
- **Por que a comparação do documento publicado é estrutural:** o `oasdiff` acusa
  diferenças de representação — `format: uuid` que o springdoc não publica,
  `minimum` e `maxLength` dos limites que só o contrato declara — e não de contrato.
  O que importa para quem consome a API é a superfície: as rotas, os métodos, o
  `operationId`, os parâmetros, o corpo da requisição e os status das respostas.
  Essa é a mesma comparação do `ContractComparator` do backend, portada para Node.

---

### 3.4. Portão do Contrato Dinâmico (Schemathesis — CI e Nightly)
- **Workflow:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), job `contracts`
  (e job `schemathesis` do [nightly](../../.github/workflows/nightly.yml), que usa a
  mesma configuração).
- **Configuração:** [`tests/contract/schemathesis.toml`](../../tests/contract/schemathesis.toml).
- **Comandos:**
  ```bash
  # A stack no ar: PostgreSQL 16 real, Central simulada, backend real.
  docker compose up -d --wait postgres
  # O opt-in do beneficiário é registrado antes do teste: a API guarda o
  # estado da operação e, sem o opt-in, a criação responde 403 em vez de 202.
  curl -sSf -X POST http://localhost:8080/api/v1/authorizations \
    -H 'Content-Type: application/json' \
    -d '{"beneficiaryId":"BEN-001","agreementId":"AGR-001"}'

  schemathesis --config-file tests/contract/schemathesis.toml \
    run contracts/consigport-api.yaml --no-color

  # A prova de que o portão está armado.
  node scripts/check-schemathesis-gate.mjs
  ```
- **O que o portão mede:** a resposta da API em execução contra o contrato
  versionado. As verificações ligadas são as que medem o contrato —
  `status_code_conformance` (o status não declarado), `response_schema_conformance`
  (o corpo fora do esquema), `content_type_conformance`, `response_headers_conformance`,
  `not_a_server_error` — e três que medem o comportamento da API:
  `ensure_resource_availability` (o recurso inexistente responde 404),
  `missing_required_header` (o header obrigatório ausente responde 400) e
  `object_level_authorization` (o recurso de outro beneficiário responde 404).
- **Por que as verificações de rigidez estão desligadas:** `positive_data_acceptance`
  e `negative_data_rejection` medem se a API aceita ou recusa um conteúdo
  específico — uma pergunta de regra de negócio, não de contrato. O `Accept-Language`
  é opcional e tem valor padrão: a API negocia o idioma e cai no padrão em vez de
  recusar a requisição, o que é um comportamento deliberado. O header é fixado em
  `pt-BR` na configuração para que o teste nunca envie um locale fora do enum.
- **Fases:** `examples` (os exemplos do contrato, enviados como estão escritos) e
  `coverage` (um caso gerado por operação, com todas as verificações). A fase
  `fuzzing` — que gera valores fora dos exemplos — espera o contrato declarar
  todas as respostas da API; o que ela encontrou está registrado como dívida no
  [`../../SDD/specs/BACKLOG.md`](../../SDD/specs/BACKLOG.md).
- **Critérios de Aceite:**
  - Todas as operações do contrato exercitadas contra a API em execução, sem
    nenhuma resposta fora do contrato.
  - Relatório publicado como artefato `schemathesis-report` (JUnit e JSON).
  - O portão armado: o contrato de fixture que esquece o `404` da API reprova o
    teste com a violação esperada (`Undocumented status code`).

---

### 3.5. Portão de Frontend (React 19.2 + RSC + Tailwind 4)
- **Comandos:**
  ```bash
  pnpm --dir frontend run lint
  pnpm --dir frontend run typecheck
  pnpm --dir frontend run test:unit
  pnpm --dir frontend run build
  ```
- **Critérios de Aceite:**
  - Zero erros de tipagem estrita no TypeScript (`tsc --noEmit`).
  - Linter ESLint e formatação Prettier 100% verdes.
  - Testes unitários de componentes e hooks com Vitest + React Testing Library aprovados.
  - Build estático / RSC gerado com sucesso sem bundles órfãos.

---

### 3.6. Portão de Testes Ponta a Ponta (Playwright — CI Only, stack local)
- **Workflow:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), job `e2e`.
- **Execução:**
  ```bash
  pnpm --dir frontend run test:e2e
  ```
  - O job sobe a stack real: PostgreSQL 16 (Docker Compose), a Central simulada e o
    backend compilados pelo próprio CI; espera as sondas de saúde dos dois serviços e
    aquece as duas JVMs antes da primeira prova.
  - A suíte roda contra o **build de produção** servido por `vite preview` — o mesmo
    artefato que o contêiner da interface publica — com `workers: 1`, porque a Central
    simulada guarda o estado da operação em memória e dois fluxos ao mesmo tempo
    competiriam pelo mesmo beneficiário.
  - O job é condicionado à existência da suíte no commit: ele acende sozinho quando
    `frontend/e2e/*.spec.ts` chega, em vez de fingir um verde que não existe.
- **Cenários Cobertos (cinco provas, três arquivos):**
  1. **Consentimento (opt-in):** o registro do consentimento leva à agenda do
     beneficiário, com as três parcelas elegíveis.
  2. **Agenda sem consentimento:** a tela nomeia o estado e oferece o caminho da
     autorização.
  3. **Caminho feliz da portabilidade:** seleção das parcelas, envio, protocolo da
     Central, acompanhamento até `Concluída` e trilha de auditoria com cada estado da
     operação, na ordem em que os eventos foram escritos.
  4. **Idempotência:** a tentativa repetida devolve a mesma operação, nunca uma
     segunda.
  5. **Rejeição da Central:** a operação recusada mostra o motivo público
     (`MARGIN_INSUFFICIENT`).
- **Critérios de Aceite:**
  - Cinco provas verdes no Chromium, sem `test.only` e sem mock de `fetch`: o
    PostgreSQL é real, a Central é simulada e a interface é o build de produção.
  - Nenhum teste conhece classe de CSS: as provas leem rótulos, regiões e botões.
  - A falha publica evidência: relatório HTML, trace, captura de tela e vídeo.
- **Artefatos:**
  - `playwright-report` — relatório HTML do Playwright.
  - `playwright-traces` — traces, capturas de tela e vídeos de cada prova.
- **Ambiente:**
  - O timeout de leitura da Central (3 s, `ARCHITECTURE.md` §11) vale para a
    aplicação; o ambiente da suíte dá 20 s ao backend por `CENTRAL_TIMEOUT_READ`,
    porque o navegador e as duas JVMs disputam o mesmo runner.

---

### 3.6.1. Portão da Stack Pública (Playwright — CD pós-deploy e Nightly)

A suíte do CI sopra o contrato contra a stack que o runner constrói. A stack
**pública** — a que o avaliador abre — tem suíte própria
(`frontend/e2e/production.spec.ts`, config `playwright.production.config.ts`):

- **CD:** o job `production-smoke` de `cd-production.yml` roda depois do deploy
  (`needs: deploy-production` — a aprovação humana do deploy já o cobre),
  **espera a stack pública subir** (orçamento de 10 min: o build da Vercel e o
  wake do plano free) e caminha a stack no navegador.
- **Nightly:** o job `production-watch` de `nightly.yml` roda a mesma suíte todo
  dia — o mock re-semeia a cada boot, o CORS só aparece quando o leitor chega e
  o free dorme entre as visitas: a vigia avisa antes do avaliador.

**Cenários cobertos (seis provas):** a porta única (um CTA); os três idiomas;
a cadeia navegador→api→Central (consentimento idempotente + agenda com as
parcelas reais); o console sem exceção durante a cadeia; o `/actuator/health`
da API e do Central; e o documento OpenAPI público (`/v3/api-docs`) — o
avaliador lê a API em vez de perguntar.

**Critérios de aceite:**
- Seis provas verdes contra as URLs públicas (a Vercel, a API e o mock no
  Render), com a suíte local intacta.
- As escritas são só as idempotentes: **nenhuma operação é submetida em
  produção** — o caminho de escrita éprovado pela suíte do contrato.
- A primeira chamada de um serviço frio custa até ~2 min: os timeouts da
  suíte (300 s por prova, 60 s de expectativa) esperam o despertar em vez de
  falhar por ele.

**Artefatos:** `production-smoke-report` (CD) e `production-watch-report`
(nightly) — relatório HTML, trace, captura e vídeo de cada prova.

---

### 3.7. Portão de Performance (k6 — CI, Nightly e Release)
- **Workflows:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) (job `k6-smoke`),
  [`.github/workflows/nightly.yml`](../../.github/workflows/nightly.yml) (job `k6-load`) e
  [`.github/workflows/release.yml`](../../.github/workflows/release.yml) (job `k6-load`).
- **Scripts:** [`tests/k6/smoke.js`](../../tests/k6/smoke.js) (5 VUs, 30 s, no PR),
  [`tests/k6/load.js`](../../tests/k6/load.js) (50 VUs, 3 min, no nightly e na
  release). O caminho da jornada é o mesmo nos dois: o consentimento, a agenda de
  descontos, a criação da operação e a leitura do estado. O teste de carga é
  **leitor** — uma em cada dez tentativas cria uma operação — porque um teste
  que só cria mede o caminho de escrita e nada mais, e porque o protocolo da
  Central tem quatro dígitos (`^PRT-[0-9]{8}-[0-9]{4}$`): uma carga que criasse
  milhares de operações empurraria a sequência da Central simulada para fora do
  padrão que o contrato declara.
- **Execução:**
  - O job sobe a stack real (PostgreSQL 16, Central simulada e backend), espera as
    sondas de saúde dos dois serviços e aquece as duas JVMs antes da medição.
  - A versão do k6 é fixada (`K6_VERSION`) para que a medição seja a mesma no PR,
    no nightly e na release.
- **Thresholds Estabelecidos:**
  - `http_req_failed`: taxa de erro **< 1%** (falhas inesperadas).
  - `http_req_duration`: **p(95) < 800 ms**.
  - `checks`: **> 99%** das verificações aprovadas e `http_reqs > 0` — um script
    que quebra antes da primeira requisição passaria os thresholds sem nenhum
    dado.
  - Os limites são os do
    [`docs/adr/0006-gitflow-ci-cd-docker-e-performance.md`](../../docs/adr/0006-gitflow-ci-cd-docker-e-performance.md);
    o valor mais estrito que esta matriz trazia antes (0,1% e 200/500 ms) não
    estava em nenhuma decisão e foi corrigido aqui.
- **Ambiente:**
  - O timeout de leitura da Central (3 s, `ARCHITECTURE.md` §11) vale para a
    aplicação; o ambiente da medição dá 20 s ao backend por
    `CENTRAL_TIMEOUT_READ`, porque as duas JVMs e o banco disputam o mesmo runner.
- **Artefatos:**
  - `k6-report.html` — relatório HTML com as requisições, a taxa de falha, os
    percentis de latência e as operações aceitas e recusadas.
  - `k6-summary.json` — o resumo do k6 em JSON, para quem quiser medir de novo.

---

### 3.8. Portão de Segurança, Segredos e Dependências
- **Workflow:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), job `security`;
  o nightly escaneia as três imagens no job `security-images`.
- **Ferramentas e o que cada uma cobre:**
  - **Gitleaks** (v8.28.0, versão fixada): varre o **diff** do pull request em busca
    de segredo commitado. A configuração é [`.gitleaks.toml`](../../.gitleaks.toml) —
    as regras padrão do Gitleaks com as exceções do repositório: o segredo HMAC
    falso dos testes, o fixture do contrato divergente e os UUIDs de
    `Idempotency-Key` que a documentação imprime como exemplo (a regra de chave
    genérica não distingue um exemplo de uma credencial).
  - **`pnpm --dir frontend audit --omit=dev --audit-level=high`**: as
    dependências de produção do frontend.
  - **Trivy**: o filesystem do repositório no PR (lê `pom.xml` e
    `package-lock.json`) e as três imagens no nightly.
  - **OWASP Dependency-Check** (12.1.3, versão fixada): as dependências do
    backend, lidas do jar que é publicado. A política do que a comparação
    significa está em
    [`dependency-check.properties`](../../dependency-check.properties) — a regra
    vive no arquivo, o workflow só diz qual check roda.
  - **Dependabot**: a atualização semanal de Maven, npm e GitHub Actions, com os
    pull requests contra `develop` e o limite de cinco PRs abertos por
    ecossistema ([`.github/dependabot.yml`](../../.github/dependabot.yml)).
- **A fonte das vulnerabilidades do Dependency-Check é uma credencial.** O
  OWASP Dependency-Check compara as dependências com uma fonte pública de
  vulnerabilidades e não roda sem ela: a chave da NVD API (segredo
  `NVD_API_KEY`) ou o token do Sonatype OSS Index (segredo `OSSINDEX_TOKEN`).
  Sem essas credenciais o passo **não roda** e o job registra o motivo no
  resumo da execução — e o **Trivy é o portão de CVE** do Java nesse caso. Um
  check sem fonte é um verde sem lâmpada atrás dele: preferimos o portão
  honesto ao portão vazio.
- **Critérios de Aceite:**
  - Nenhum segredo no diff do pull request.
  - Nenhuma vulnerabilidade `CRITICAL` ou `HIGH` sem mitigação conhecida nos
    pacotes base das imagens.
  - Nenhuma dependência de produção com vulnerabilidade `high` ou `critical`.
  - Nenhuma dependência do backend com CVSS ≥ 8 no relatório do
    Dependency-Check, quando a fonte de vulnerabilidades está configurada.
- **Artefatos:**
  - `gitleaks-report.json` — o relatório da varredura do diff.
  - `dependency-check-report.json` — o relatório do Dependency-Check, quando ele
    roda.

---

### 3.9. Portão de Release e Entrega Contínua
- **Workflows:** [`.github/workflows/release.yml`](../../.github/workflows/release.yml),
  [`.github/workflows/cd-develop.yml`](../../.github/workflows/cd-develop.yml) e
  [`.github/workflows/cd-production.yml`](../../.github/workflows/cd-production.yml).
- **Versionamento:**
  - `release-please` (tipo `simple`, uma versão para a plataforma) lê os Conventional
    Commits e abre o PR de release; o merge desse PR cria a tag `vX.Y.Z` e o
    CHANGELOG. Configuração em
    [`../../release-please-config.json`](../../release-please-config.json) e
    [`../../.release-please-manifest.json`](../../.release-please-manifest.json).
  - As seções do changelog nascem em pt-BR (`Funcionalidades`, `Correções`,
    `Integração contínua`, …) e o texto de cada entrada é reescrito em pt-BR no PR
    de release, antes do merge.
- **Publicação no GHCR:**
  - Cada tag publica as imagens de release em `ghcr.io/marcelinosandroni/consigport-platform/<imagem>`
    com as tags `vX.Y.Z`, `X.Y.Z` e `latest`. Uma pré-release nunca move a `latest`.
  - O digest de cada imagem publicada aparece no resumo do run.
- **Deploy de DEV:**
  - Todo merge em `develop` dispara o `cd-develop`: imagens `sha-<short>` e
    [`../../compose.dev.yaml`](../../compose.dev.yaml) na VM, com quatro health probes
    (backend, mock API, front e painel). O rollback é redisparar o SHA anterior.
- **Deploy de produção:**
  - `cd-production` é `workflow_dispatch` e **espera a aprovação manual** do ambiente
    `production` (revisor obrigatório, sem bypass de administrador) antes de baixar
    qualquer imagem. O compose exige as referências por digest e não tem segredo padrão.
- **Critérios de Aceite:**
  - `release-please` em dry-run propõe a próxima versão SemVer.
  - `docker build` das três imagens e `docker compose config -q` dos três arquivos de
    compose com exit 0.
  - O run do `cd-develop` mostra `UP` nos quatro serviços do DEV.
  - O run de produção fica **esperando a aprovação** — e só sobe depois dela.
  - O rollback para a tag anterior passa pelo mesmo caminho, com os digests da tag
    anterior.

Fluxo completo, com rollback e comandos: [`../process/RELEASE.md`](../process/RELEASE.md).

---

## 4. Política de Bloqueio e Resolução de Falhas

1. Se qualquer portão falhar no PR, o merge é estritamente bloqueado pela governança do GitHub (Branch Protection Rules em `develop` e `main`).
2. O agente ou engenheiro responsável deve:
   - Reproduzir a falha localmente (para gates locais).
   - Analisar o log do step correspondente no GitHub Actions.
   - Aplicar a correção atômica, incluir evidência e atualizar o PR.
