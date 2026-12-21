# ⚡ ConsigPort — Plataforma de Portabilidade de Convênios de Desconto em Folha

> Solução fullstack para portabilidade de convênios de desconto em folha, orquestração assíncrona, integridade criptográfica HMAC-SHA256, idempotência estrita e trilha de auditoria append-only imutável.
>
> 🚀 **Desenvolvido com:** Java 21, Spring Boot 3.5.x, React 19.2 (Vite RSC), PostgreSQL 16, OpenAPI 3.1 e Docker Compose.

---

## 📌 Sumário Executivo e Visão Geral

O **ConsigPort** assume o papel de credor cessionário de parcelas de convênios consignados. A plataforma interage com uma **Central de Convênios** externa para:
1. **Capturar a autorização (*opt-in*)** do beneficiário vinculada a um identificador único.
2. **Consultar a agenda de descontos futuros** com parcelas elegíveis (`OPEN`).
3. **Solicitar a operação de portabilidade** com integridade HMAC e chave de idempotência (`Idempotency-Key`).
4. **Acompanhar o ciclo assíncrono** com protocolo retornado (`202 Accepted`), polling inteligente com backoff honrando `Retry-After: 2` e estados terminais (`COMPLETED` ou `REJECTED`).
5. **Manter trilha de auditoria append-only imutável** via gatilhos no banco de dados e eventos de domínio.

O sistema é **completo e demonstrável**: o contrato OpenAPI é a fonte da verdade, o backend tem o domínio isolado de infraestrutura, a interface fala com a API real, e o CI prova contrato, navegador, performance, segurança e entrega.

---

## 🏛️ Topologia de Execução do Monorepo

O sistema é composto por 3 módulos executáveis independentes e um banco relacional, orquestrados em rede bridge isolada via **Docker Compose**:

```mermaid
flowchart TB
    subgraph Client["Cliente / Navegador"]
        Browser["👤 Operador ConsigPort (Browser)"]
    end

    subgraph Platform["Plataforma ConsigPort (consigport-net)"]
        Frontend["🌐 frontend/\nReact 19.2 + Vite RSC + Tailwind 4\n(Porta: 5173)"]
        Backend["⚙️ backend/\nJava 21 + Spring Boot 3.5.x\nHexagonal + DDD + ACL\n(Porta: 8080)"]
        Postgres[("🗄️ PostgreSQL 16\nOperações, Auditoria, Idempotência\n(Porta: 5432)")]
    end

    subgraph External["Ambiente Externo Simulado"]
        Mock["🏛️ central-convenios-mock-api/\nCentral de Convênios (Mock Stateful)\nSimulação 202/204 + Delay 2s + Falhas\n(Porta: 8081)"]
    end

    Browser -->|HTTP / SSR| Frontend
    Frontend -->|REST /api/v1| Backend
    Backend -->|JDBC / Flyway| Postgres
    Backend -->|REST + HMAC-SHA256 (Contrato PT)| Mock

    classDef core fill:#161b22,stroke:#58a6ff,stroke-width:2px,color:#fff;
    classDef ext fill:#161b22,stroke:#d29922,stroke-width:2px,color:#fff;
    classDef db fill:#161b22,stroke:#bc8cff,stroke-width:2px,color:#fff;
    class Frontend,Backend core;
    class Mock ext;
    class Postgres db;
```

### Módulos e Portas

| Módulo | Tecnologia | Responsabilidade | Porta |
|---|---|---|:---:|
| **`frontend/`** | React 19.2 + Vite RSC + Tailwind 4 | Interface do operador, streaming SSR, hidratação seletiva, tema Matrix e timeline de auditoria. | `5173` |
| **`backend/`** | Java 21 + Spring Boot 3.5.x | Núcleo de negócio com Arquitetura Hexagonal, DDD puro, Camada Anticorrupção (ACL), HMAC, polling e eventos. | `8080` |
| **`central-convenios-mock-api/`** | Java 21 + Spring MVC (em memória) | Mock stateful da Central externa com contrato em português, respostas assíncronas (202/204), delay e injeção de falhas. | `8081` |
| **`central-convenios-mock-web/`** | React 19 + Vite + nginx | Painel do mock (Payroll Hub): dashboards, cadastros, console de caos e logs ao vivo. | `5174` |
| **`postgres`** | PostgreSQL 16 Alpine | Persistência relacional com migrações Flyway e triggers de imutabilidade. | `5432` |

---

## ⬡ Arquitetura Hexagonal & Camada Anticorrupção (ACL)

O backend segue a **Arquitetura Hexagonal (Ports & Adapters)** com **Domain-Driven Design (DDD)** estrito:

```mermaid
flowchart TD
    subgraph Inbound["1. Inbound Adapters (adapters.in.web)"]
        REST["REST Controllers\n/api/v1/authorizations\n/api/v1/portability-operations"]
        Idem["IdempotencyFilter\nUUID Header Validation"]
    end

    subgraph App["2. Application Layer (application.usecases)"]
        UC["Casos de Uso / Inbound Ports:\n- RegisterAuthorizationUseCase\n- RequestPortabilityUseCase\n- PollPortabilityStatusUseCase"]
        PortsOut["Portas de Saída (Interfaces):\n- PortabilityRepositoryPort\n- CentralClientPort\n- EventAuditRepositoryPort"]
    end

    subgraph Domain["3. Domain Core Puro (domain.model) - Zero Frameworks"]
        Agg["PortabilityOperation (Agregado Raiz)"]
        Auth["Authorization (Entidade)"]
        VO["Value Objects:\nReceivingAccount, Installment, Money"]
        StateMachine["Máquina de Estados Terminal"]
    end

    subgraph ACL["4. Camada Anticorrupção (adapters.out.central.acl)"]
        Translator["CentralAntiCorruptionLayer\nTradução PT ⇄ EN\nPENDENTE ⇄ PENDING\nbeneficiarioId ⇄ beneficiaryId"]
    end

    subgraph Outbound["5. Outbound Adapters (adapters.out.*)"]
        JPA["PostgresJpaRepositoryAdapter\nSpring Data JPA + @Immutable Trigger"]
        HTTP["CentralRestClientAdapter\nWebClient + HMAC-SHA256 + Resilience4j"]
    end

    REST --> UC
    Idem --> UC
    UC --> Agg
    UC --> Auth
    Agg -.-> VO
    Agg -.-> StateMachine
    UC --> PortsOut
    PortsOut --> JPA
    PortsOut --> Translator
    Translator --> HTTP

    classDef dom fill:#0d2818,stroke:#3fb950,stroke-width:2px,color:#fff;
    classDef app fill:#0c2d48,stroke:#58a6ff,stroke-width:2px,color:#fff;
    classDef acl fill:#3d2c00,stroke:#d29922,stroke-width:2px,color:#fff;
    class Domain dom;
    class App app;
    class ACL acl;
```

### Principais Invariantes Arquiteturais
* **Domínio 100% Puro:** O pacote `domain` não referencia nenhuma dependência do Spring Framework, Hibernate, JPA ou bibliotecas de terceiros (validado via **ArchUnit**).
* **Camada Anticorrupção (ACL):** O vocabulário externo da Central (em português: `beneficiarioId`, `protocolo`, `PENDENTE`) não contamina o domínio (em inglês: `beneficiaryId`, `protocol`, `PENDING`).
* **Trilha Imutável (Append-Only):** A tabela `operation_events` possui trigger SQL que bloqueia qualquer operação de `UPDATE` ou `DELETE`, garantindo histórico não violável.

---

## 🔄 Ciclo de Vida da Operação & Fluxo Assíncrono

```mermaid
sequenceDiagram
    autonumber
    actor Operador as 👤 Operador
    participant Backend as ⚙️ Backend Core
    participant DB as 🗄️ PostgreSQL 16
    participant Central as 🏛️ Central Mock

    Operador->>Backend: POST /api/v1/portability-operations [Idempotency-Key]
    Backend->>DB: Salva operação (CREATED) + Evento 1
    Backend->>Central: POST /operacoes-portabilidade [Assinado HMAC-SHA256]
    Central-->>Backend: 202 Accepted { protocolo: "PRT-01" }
    Backend->>DB: Atualiza (PENDING, protocolo) + Evento 2
    Backend-->>Operador: 202 Accepted { status: "PENDING" }

    loop Polling com Backoff (honrando Retry-After)
        Backend->>Central: GET /operacoes-portabilidade/PRT-01
        alt Processamento em andamento
            Central-->>Backend: 204 No Content [Retry-After: 2]
        else Finalizado
            Central-->>Backend: 200 OK { status: "CONFIRMADA" }
        end
    end

    Backend->>DB: Atualiza conta de recebimento & status (COMPLETED) + Evento Final
    Operador->>Backend: GET /api/v1/portability-operations/{id}
    Backend-->>Operador: 200 OK { status: "COMPLETED", auditTrail: [...] }
```

---

## 🚀 Como Executar

### Pré-requisitos
* **Docker & Docker Compose** (versão 24+) — é o caminho completo e o recomendado.
* **Java 21 JDK** e **Node.js 20+** — só para rodar os módulos fora do Docker.

### Subindo o ambiente completo

```bash
# Sobe PostgreSQL, o mock da Central, o backend e o frontend — os quatro
# serviços, cada um com seu healthcheck.
docker compose up -d --build --wait --wait-timeout 300

# O estado da stack
docker compose ps
```

```text
NAME                              STATUS
consigport-postgres               healthy
consigport-central-convenios-mock-api healthy
consigport-backend                healthy
consigport-frontend               healthy
```

> **As imagens são construídas do código**, com os mesmos Dockerfiles que o
> pipeline de release publica no GHCR: o que roda aqui é o mesmo artefato que
> vai para o DEV e para a produção. O `--build` é o que reconstrói depois de uma
> mudança; sem ele, o Compose reusa as imagens já construídas.

Para derrubar a stack e apagar o volume local:

```bash
docker compose down -v
```

### URLs e Endpoints

Com o gateway de aliases (`docker/gateway/nginx.conf`, porta 80):

| Alias | Serve |
|---|---|
| `http://consigport.localhost` | app ConsigPort (frontend) |
| `http://payrollhub.localhost` | painel Payroll Hub |
| `http://consigportapi.localhost` | API do backend — a raiz cai no Swagger UI |
| `http://payrollhubapi.localhost` | mock da Central — a raiz cai no Swagger UI |

Os nomes com sufixo `.localhost` resolvem para 127.0.0.1 no macOS e no Chrome sem
tocar no `/etc/hosts`. Para usar os nomes pelados (`consigport`, `payrollhub`,
`consigportapi`, `payrollhubapi`):

```bash
sudo sh -c 'printf "127.0.0.1 consigport payrollhub consigportapi payrollhubapi\n" >> /etc/hosts'
```

Por porta, sem o gateway:
* **Frontend Web:** `http://localhost:5173`
* **Backend API Swagger:** `http://localhost:8080/swagger-ui.html`
* **Contrato publicado (OpenAPI 3.1):** `http://localhost:8080/v3/api-docs`
* **Central Mock OpenAPI:** `http://localhost:8081/swagger-ui.html`
* **Matriz de Rastreabilidade:** Abra `docs/architecture/traceability-matrix.html` diretamente no navegador.

### As stacks

| Arquivo | Quando | Imagens |
|---|---|---|
| [`compose.yaml`](compose.yaml) | Desenvolvimento local. Sobe do fonte. | `build:` a partir do repositório |
| [`compose.dev.yaml`](compose.dev.yaml) | DEV na VM, alimentado por todo merge em `develop` (`cd-develop`). | Publicadas no GHCR como `sha-<short>` |
| [`compose.production.yaml`](compose.production.yaml) | Produção, depois do `workflow_dispatch` aprovado. | Publicadas no GHCR, sobem **por digest**, sem segredo default |
| [`compose.staging.yaml`](compose.staging.yaml) | **Aposentado** (referência histórica). | — |

### Branches e ambientes

- **`develop`** — integração; todo merge dispara o `cd-develop` e atualiza o DEV.
- **`main`** — produção; recebe `develop` **somente quando o owner pede uma release**.
- **Agentes de IA atuam apenas na `develop`**; `main` não é promovida sem pedido explícito.
- `staging` está aposentado. Detalhes em [`docs/process/GITFLOW.md`](docs/process/GITFLOW.md).

---

## 🔧 Variáveis de Ambiente

O template completo está em [`.env.example`](.env.example) — copie para `.env`
(`cp .env.example .env`) para mudar os padrões. O Compose lê o `.env`
automaticamente, e **nenhum arquivo `.env` é commitado**.

### Banco de dados

| Variável | Padrão | Para que serve |
|---|---|---|
| `POSTGRES_DB` | `consigport` | Nome do banco. |
| `POSTGRES_USER` | `consigport` | Usuário do banco. |
| `POSTGRES_PASSWORD` | `consigport` | Senha do banco. **Obrigatória em produção.** |
| `POSTGRES_PORT` | `5432` | Porta publicada do PostgreSQL. |
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/consigport` | JDBC do backend fora do Docker (o Compose monta a própria). |

### Portas

| Variável | Padrão | Para que serve |
|---|---|---|
| `SERVER_PORT` | `8080` | Porta HTTP da API. |
| `BACKEND_PORT` | `8080` | Porta publicada do backend. |
| `MOCK_PORT` | `8081` | Porta publicada do mock da Central. |
| `FRONTEND_PORT` | `5173` | Porta publicada do frontend. |

### Integridade e integração com a Central

| Variável | Padrão | Para que serve |
|---|---|---|
| `HMAC_SECRET` | `consigport-hmac-test-secret-2026` | Segredo com que o backend assina a requisição para a Central. **Obrigatório em produção.** |
| `MOCK_HMAC_SECRET` | `consigport-hmac-test-secret-2026` | Segredo com que o mock valida a assinatura. **Tem de ser igual ao `HMAC_SECRET`** — o mock recalcula a assinatura e recusa (`401`) a que ele não consegue reproduzir. |
| `CENTRAL_BASE_URL` | `http://central-convenios-mock-api:8081` | Onde o backend procura a Central. **Apontar para a Central real é o que remove o mock da stack.** |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origens que o navegador pode chamar. Fora do `localhost`, a variável precisa mudar. |
| `MOCK_HMAC_ENABLED` | `true` | Liga e desliga a validação da assinatura no mock. |
| `MOCK_HMAC_TOLERANCE_SECONDS` | `300` | Tolerância do timestamp da assinatura (±300 s). |

### Resiliência e worker de polling

| Variável | Padrão | Para que serve |
|---|---|---|
| `CENTRAL_RETRY_MAX_ATTEMPTS` | `3` | Tentativas de envio para a Central. |
| `CENTRAL_RETRY_DELAY` | `500ms` | Intervalo entre as tentativas. |
| `CENTRAL_TIMEOUT_CONNECT` | `2s` | Timeout de conexão. |
| `CENTRAL_TIMEOUT_READ` | `3s` | Timeout de leitura. |
| `CENTRAL_INTEGRATION_BACKOFF` | `60s` | Espera antes de retomar uma operação que falhou na integração. |
| `CENTRAL_POLL_ENABLED` | `true` | Liga e desliga o worker de polling. |
| `CENTRAL_POLL_INTERVAL` | `2s` | Intervalo entre polls (quando a Central não manda `Retry-After`). |
| `CENTRAL_POLL_FIXED_DELAY` | `2s` | De quanto em quanto tempo o worker acorda. |
| `CENTRAL_POLL_BATCH_SIZE` | `20` | Operações examinadas por ciclo de polling. |
| `CENTRAL_POLL_BACKOFF_BASE` | `2s` | Base do backoff exponencial após uma falha. |
| `CENTRAL_POLL_BACKOFF_CEILING` | `60s` | Teto do backoff. |
| `CENTRAL_CIRCUIT_WINDOW_SIZE` | `10` | Janela do circuit breaker. |
| `CENTRAL_CIRCUIT_FAILURE_THRESHOLD` | `0.5` | Taxa de falha que abre o circuito. |
| `CENTRAL_CIRCUIT_OPEN_DURATION` | `10s` | Tempo que o circuito fica aberto. |
| `CENTRAL_CIRCUIT_HALF_OPEN_CALLS` | `3` | Chamadas em *half-open*. |

### Simulação do mock e frontend

| Variável | Padrão | Para que serve |
|---|---|---|
| `MOCK_CONFIRMATION_DELAY_MS` | `4000` | Atraso até a Central simulada confirmar (ou rejeitar) a operação. |
| `MOCK_TIMEOUT_DELAY_MS` | `6000` | Atraso dos cenários de timeout (beneficiário com sufixo `-TIMEOUT`). |
| `VITE_API_BASE_URL` | `http://localhost:8080` | URL da API que o **navegador** chama. **É uma variável de build**: o Vite a embute no bundle, então mudá-la depois do `docker compose build` não muda o bundle. |

### Obrigatórias em produção

`POSTGRES_PASSWORD`, `HMAC_SECRET`, `MOCK_HMAC_SECRET` e as três referências de
imagem por digest (`IMAGE_BACKEND`, `IMAGE_CENTRAL_CONVENIOS_MOCK`,
`IMAGE_FRONTEND`). Sem qualquer uma delas o `compose.production.yaml` **não sobe**
— o erro sai no `docker compose config`, antes de qualquer container.

---

## 🎬 Fluxo Demonstrável

O caminho completo, do consentimento à trilha de auditoria, está no
**roteiro de demo de 5 minutos**: [`docs/demo/ROTEIRO.md`](docs/demo/ROTEIRO.md).

| Passo | Tela | O que acontece |
|---|---|---|
| 1 | `/autorizacao` | `BEN-001` + `AGR-001` → **Autorizar** → `201` (ou `200` no replay). |
| 2 | `/agenda?beneficiaryId=BEN-001` | Parcelas elegíveis da Central; a seleção vai na URL. |
| 3 | `/portabilidade?…&installments=PAR-001` | Conta de recebimento → **Enviar operação** → `202` com o protocolo `PRT-…`. |
| 4 | `/operacoes?operationId=…` | Polling a cada 2 s: `Em andamento` → `Concluída` (ou `Rejeitada`). |
| 5 | `/auditoria?operationId=…` | Os eventos da operação, na ordem, com a resposta bruta da Central. |

Beneficiários prontos para a demo: `BEN-001` (caminho feliz), `BEN-REJ` (rejeitado
por margem) e `BEN-MARGIN` (parcela acima do limite de R$ 5.000,00 da Central).

---

## 📋 Decisões Arquiteturais (ADRs)

| ADR | Título | Decisão Central |
|---|---|---|
| [**ADR-0001**](docs/adr/0001-hexagonal-ddd-acl-e-mock-isolado.md) | Hexagonal, DDD, ACL e Mock Isolado | Domínio desacoplado de infraestrutura, isolamento da Central via ACL e simulação em módulo Java dedicado. |
| [**ADR-0002**](docs/adr/0002-integridade-hmac-e-idempotencia.md) | Integridade HMAC e Idempotência | Assinatura HMAC-SHA256 (`X-Signature`) contra replay (±300s) e chave `Idempotency-Key` com constraint única no banco. |
| [**ADR-0003**](docs/adr/0003-assincronismo-polling-e-trilha-imutavel.md) | Assincronismo, Polling e Trilha Imutável | Resposta imediata `202`, polling com backoff respeitando `Retry-After: 2` e auditoria append-only garantida por trigger SQL. |
| [**ADR-0004**](docs/adr/0004-contrato-openapi-versionamento-e-i18n.md) | OpenAPI First, Versionamento e i18n | Contratos OpenAPI 3.1 como fonte da verdade, Spectral, oasdiff e i18n nativo (`pt-BR`, `en`, `es`). |
| [**ADR-0005**](docs/adr/0005-frontend-rsc-design-e-renderizacao.md) | Frontend RSC sem Next.js e Design Matrix | React 19.2 com Vite RSC oficial, streaming SSR, hidratação seletiva e design tokens Matrix em Tailwind 4. |
| [**ADR-0006**](docs/adr/0006-gitflow-ci-cd-docker-e-performance.md) | Gitflow, CI/CD, Docker e Performance | Dois branches longos (`main` ← `develop`), DEV automático a cada merge em `develop`, release de produção manual e k6 no CI. |

---

## ⚖️ Trade-offs

Cada decisão acima tem um custo. Estes são os que o projeto aceitou pagar:

| Decisão | O que se ganha | O que se paga |
|---|---|---|
| **Hexagonal + ACL** | Trocar a Central (ou o banco) sem tocar no domínio; o vocabulário dela não vaza para o código. | Portas, tradutores e adapters: mais código e mais indireção para ler um caso simples. |
| **Contrato primeiro** (OpenAPI, Spectral, `oasdiff`) | Nenhum consumidor quebra sem o CI dizer; o contrato publicado é comparável com o do código. | Ceremony antes de codar, e um snapshot que precisa ser atualizado a cada mudança legítima. |
| **Assíncrono com polling** | A API responde `202` na hora e a Central não precisa garantir callback (com webhook, o callback perdido é operação perdida). | Atraso até o estado terminal e um worker que precisa de escala horizontal. |
| **Idempotência por constraint no banco** | A garantia final é do banco: nenhum duplo clique, nenhum retry de rede, cria duas operações. | A chave precisa ser gerada antes do envio, e a constraint ocupa espaço no banco. |
| **Trilha append-only com trigger SQL** | O histórico não pode ser reescrito nem apagado — nem por um bug da aplicação. | Um evento errado não pode ser corrigido: só pode ser compensado por outro evento. |
| **Mock da Central em módulo Java separado** | O backend nunca é testado contra a Central real; a simulação é reproduzível e tem contrato próprio em português. | Dois contratos para manter (o público e o da Central) e a camada de tradução entre eles. |
| **Frontend RSC sem Next.js** | Controle do build, sem o runtime do Next e com RSC oficial do Vite. | A configuração de RSC, do preview e do bundle é nossa — e a imagem de runtime carrega o `node_modules` inteiro. |
| **Digest no deploy, em vez de tag** | A tag diz a versão, o digest diz o conteúdo: uma republicação não muda a stack no ar. | Um passo a mais (resolver o digest) e um rollback que republica a tag anterior. |
| **Trivy como portão de CVE do Java** | Roda sem credencial e sem os ~20 GB da base do NVD. | O OWASP Dependency-Check fica pronto, mas **depende** de `NVD_API_KEY` ou `OSSINDEX_TOKEN` para ter fonte de vulnerabilidade. |
| **Contrato de segurança no diff do PR** | O portão é barato e rápido, e roda em todo PR. | Um segredo que entrou antes da adoção do Gitleaks só é pego se o arquivo for tocado de novo. |
| **Branch protection desligada** | Ninguém fica esperando revisão para avançar; a decisão é do responsável. | O CI verde é a única rede: um merge sem revisão passa se os 11 checks estiverem verdes. |
| **Medição de performance no CI** | O número que o portão mostra é o do runner (2 vCPUs), que é o pior caso prático. | ~1m20s de CI por PR com o smoke do k6. |

---

## 🛡️ Portões de Qualidade (Quality Gates)

O desenvolvimento segue a política de **Portões de Qualidade Automatizados** definida em [`docs/quality/GATES.md`](docs/quality/GATES.md):

* **Localmente:**
  * Validação de documentação e links relativos: `node SDD/SKILLS/check-docs/check-docs.mjs .`
  * Validação de regras e especificações SDD: `node scripts/check-specs.mjs`
  * Validação de desenhos e arquitetura: `node scripts/check-architecture.mjs`
  * Formatação e testes unitários: `./mvnw spotless:check` e `pnpm --dir frontend run test:unit`
* **No CI/CD (GitHub Actions) — 11 checks em todo PR:**
  * Lint e quebra de contratos OpenAPI via **Spectral** e **oasdiff**.
  * Contrato dinâmico com **Schemathesis** contra a API em execução.
  * Regras arquiteturais e isolamento de domínio via **ArchUnit**.
  * Cobertura de testes ≥ 80% via **JaCoCo**.
  * Testes ponta a ponta via **Playwright**, contra a stack real.
  * Testes de performance via **k6** — thresholds do ADR-0006: `http_req_failed < 1%` e `p95 < 800 ms`.
  * Segurança via **Gitleaks** (diff), **`npm audit`**, **Trivy** e **OWASP Dependency-Check**.
  * Entrega contínua: merge em `develop` → `cd-develop` (DEV na VM) → release pedida pelo owner → `main` → `cd-production` (dispatch + aprovação manual).

O fluxo de release está em [`docs/process/RELEASE.md`](docs/process/RELEASE.md).
O deploy da stack pública (frontend na Vercel, backend e mock no Render) está
em [`docs/process/DEPLOY.md`](docs/process/DEPLOY.md).

---

## 🤖 Governança de IA (AI Harness)

O ConsigPort segue o protocolo **SDD (Spec-Driven Development)** para interação segura e auditável com agentes de Inteligência Artificial:
* **Contexto em 3 Camadas (Tiers):** Detalhado no [`AGENTS.md`](AGENTS.md).
* **Visão Geral do Protocolo:** [`docs/ai-harness/HARNESS_OVERVIEW.md`](docs/ai-harness/HARNESS_OVERVIEW.md).
* **Diário de Sessões e Modelos:** [`docs/ai-harness/AI_USAGE_LOG.md`](docs/ai-harness/AI_USAGE_LOG.md).
* **Registro de Evidências:** [`SDD/docs/EVIDENCE.md`](SDD/docs/EVIDENCE.md).

---

## 🧭 Matriz de Rastreabilidade Interativa

O projeto disponibiliza uma **Matriz de Rastreabilidade Interativa em HTML/CSS** que correlaciona todos os requisitos do desafio técnico com as regras de negócio, ADRs, módulos e critérios de teste:

* 🌐 **Visualizador Interativo:** Abra [`docs/architecture/traceability-matrix.html`](docs/architecture/traceability-matrix.html) no navegador para:
  * Filtrar requisitos por busca textual em tempo real.
  * Segmentar entre **Requisitos Funcionais (RF)**, **Não-Funcionais (RNF)** e **Restrições Técnicas/IA (REST)**.
  * Inspecionar os diagramas em SVG nativo e Mermaid das camadas hexagonais e fluxos.
* 📄 **Documentação em Markdown:** Consulte [`docs/architecture/ARCHITECTURE_AND_TRACEABILITY.md`](docs/architecture/ARCHITECTURE_AND_TRACEABILITY.md).

---

## 🛣️ Próximos Passos

O que está em aberto, em ordem de impacto. A lista viva (com o porquê de cada
item) está em [`SDD/specs/BACKLOG.md`](SDD/specs/BACKLOG.md).

1. **Credencial para o OWASP Dependency-Check** — `NVD_API_KEY` (gratuita na
   NVD) ou `OSSINDEX_TOKEN`. Sem elas o check de Java não roda, e o portão de
   CVE fica só no Trivy.
2. **Host persistente de DEV e produção** — o DEV já roda na VM (`compose.dev.yaml`);
   falta o host persistente de produção. O deploy de produção hoje roda no runner
   do GitHub, que é efêmero: a aprovação, o digest e o compose já são os de
   produção; o host é o que falta.
3. **Alinhar o contrato com o que a API já responde** — `400 VALIDATION_ERROR`,
   `403 AUTHORIZATION_REQUIRED` no `POST /portability-operations` e
   `503 CENTRAL_UNAVAILABLE`; `page` sem `maximum`; `installmentIds` sem
   `maxLength`; e o `500 INTERNAL_ERROR` que um `Content-Type` malformado
   provoca.
4. **Escalar o worker de polling** — 20 operações a cada 2 s contra ~16
   criações por segundo: a fila de pendentes cresce. Falta o lock
   distribuído para rodar mais de uma instância.
5. **Ligar a Central real** — `CENTRAL_BASE_URL`, credenciamento e o segredo
   HMAC de verdade; o mock sai da stack no mesmo dia.
6. **Injetar `VITE_API_BASE_URL` no build de DEV e produção** — hoje o
   bundle embute `http://localhost:8080`, o que só funciona porque o deploy
   roda no mesmo runner que a API.
7. **Religar as fases de fuzzing do Schemathesis** — estão desligadas até o
   contrato alinhar (item 3).
8. **Atualizar as dependências defasadas do frontend** — React 19.3, i18next
   27, `openapi-fetch` 0.17 e TypeScript 7. O Dependabot abre os PRs
   automaticamente, contra `develop`.
