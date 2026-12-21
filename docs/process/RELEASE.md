# 🚀 Release e Entrega Contínua — ConsigPort

> Como um merge em `develop` chega ao DEV, e como uma release pedida pelo owner
> chega à produção. Referências: [ADR-0006](../../docs/adr/0006-gitflow-ci-cd-docker-e-performance.md),
> [`GATES.md`](../quality/GATES.md), [`GITFLOW.md`](./GITFLOW.md) e
> [`branch-flow-environments.md`](../spec/branch-flow-environments.md).

---

## 1. Visão Geral

```mermaid
flowchart LR
  A[PR aprovado<br/>merge em develop] --> B[cd-develop]
  B --> C[imagens sha-&lt;short&gt;<br/>GHCR]
  C --> D[DEV na VM<br/>compose.dev.yaml]
  D --> E{Owner valida<br/>nos domínios DEV}
  E -->|pedido explícito de release| F[PR develop → main]
  F --> G[release-please<br/>CHANGELOG + tag vX.Y.Z]
  G --> H[publish-images<br/>GHCR]
  H --> I[cd-production<br/>workflow_dispatch + aprovação]
  I --> J[produção por digest]
```

- **Integração é automática.** Todo merge em `develop` dispara o `cd-develop`,
  que publica imagens `sha-<short>` e sobe o DEV.
- **Release é manual.** `develop` só vai para `main` quando o owner pede. A tag
  registra a versão; ela **não** dispara deploy.
- **Produção é um dispatch aprovado.** O owner dispara o `cd-production` e o
  environment `production` exige a aprovação dele antes de baixar imagem.
- **O digest é o que roda.** Uma tag que se move depois não muda a stack no ar.
- **Uma versão para a plataforma inteira.** O `release-please` roda no tipo
  `simple`: a tag `vX.Y.Z` cobre backend, mock API e frontend.

---

## 2. Configuração

| Arquivo | Papel |
|---|---|
| [`../../release-please-config.json`](../../release-please-config.json) | Tipo de release, caminho do CHANGELOG, regras de SemVer e as seções em pt-BR. |
| [`../../.release-please-manifest.json`](../../.release-please-manifest.json) | Versão corrente por pacote (`.` = plataforma). |
| [`.github/workflows/release.yml`](../../.github/workflows/release.yml) | PR de release, CHANGELOG, tag e publicação no GHCR. |
| [`.github/workflows/cd-develop.yml`](../../.github/workflows/cd-develop.yml) | Imagens `sha-<short>` + deploy automático no DEV. |
| [`.github/workflows/cd-production.yml`](../../.github/workflows/cd-production.yml) | Deploy de produção por digest, `workflow_dispatch` + aprovação. |
| [`../../compose.dev.yaml`](../../compose.dev.yaml) | Stack do DEV na VM (quatro serviços). |
| [`../../compose.production.yaml`](../../compose.production.yaml) | Stack de produção por digest, sem segredo padrão. |
| `backend/Dockerfile`, `central-convenios-mock-api/Dockerfile`, `frontend/Dockerfile`, `central-convenios-mock-web/Dockerfile` | As imagens; o painel do mock é DEV-only. |

> **`compose.staging.yaml` e `render.staging.yaml`** ficam como referência
> histórica do staging aposentado. Nenhum workflow os usa.

---

## 3. Fluxo de Release

1. **Integração.** O PR da task é mergeado em `develop`; o CI precisa estar verde.
2. **DEV.** O `cd-develop` publica as imagens `sha-<short>` e sobe
   `compose.dev.yaml` na VM. Quatro health probes: backend, mock API, front e painel.
3. **Validação.** O owner valida o fluxo nos domínios DEV
   (`consigport.dev…`, `payrollhub.dev…`).
4. **Pedido de release.** Só depois da validação o owner pede a release e o PR
   `develop` → `main` é aberto e aprovado.
5. **Tag.** O `release-please` abre o PR de release; o merge cria a tag
   `vX.Y.Z` e a release no GitHub. Ninguém escreve a tag à mão.
6. **Imagens.** O push da tag publica `vX.Y.Z`, `X.Y.Z` e `latest` no GHCR.
7. **Produção.** O owner dispara `cd-production` com a tag; o environment
   `production` exige a aprovação. Aprovado, o stack sobe por digest.

### Dry-run local

```bash
npx release-please@17.11.2 release-pr --dry-run \
  --repo-url https://github.com/marcelinosandroni/consigport-platform
```

---

## 4. Imagens

| Imagem | Contexto de build | Runtime | Porta |
|---|---|---|---|
| `backend` | raiz (`-f backend/Dockerfile`) | `eclipse-temurin:21-jre-alpine`, usuário `consigport` | 8080 |
| `central-convenios-mock-api` | raiz (`-f central-convenios-mock-api/Dockerfile`) | `eclipse-temurin:21-jre-alpine`, usuário `consigport` | 8081 |
| `frontend` | raiz (`-f frontend/Dockerfile`) | `node:24-alpine`, usuário `node` | 5173 |
| `central-convenios-mock-web` | `./central-convenios-mock-web` | `nginx:alpine` | 5174 |

- O contexto é a **raiz** para os módulos Maven e o frontend; o painel usa o
  próprio diretório (o Dockerfile copia `dist`).
- As imagens rodam sem privilégio e trazem `HEALTHCHECK` próprio.
- O painel é **DEV-only**: não entra em `compose.production.yaml`.

Build local:

```bash
docker build -f backend/Dockerfile -t consigport-backend:local .
docker build -f central-convenios-mock-api/Dockerfile -t consigport-central-convenios-mock-api:local .
docker build -f frontend/Dockerfile -t consigport-frontend:local .
docker build -f central-convenios-mock-web/Dockerfile -t consigport-central-convenios-mock-web:local ./central-convenios-mock-web
```

---

## 5. Deploy de DEV

```bash
export IMAGE_TAG="sha-<short>"
export IMAGE_REPOSITORY="ghcr.io/marcelinosandroni/consigport-platform"
docker compose --env-file /etc/consigport/dev.env -f compose.dev.yaml up -d --wait --wait-timeout 300
curl -fsS http://localhost:8080/actuator/health
curl -fsS http://localhost:8081/actuator/health
curl -fsS -o /dev/null http://localhost:5173/
curl -fsS -o /dev/null http://localhost:5174/
```

- Secrets do workflow: `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`.
- Variável do repositório: `DEV_DEPLOY_ENABLED=true` (sem ela, o job de deploy
  fica pulado e o workflow não falha por VM não configurada).
- Segredos da stack: `/etc/consigport/dev.env` (mode 600), nunca no repositório.
- Rollback: redisparar o `cd-develop` no commit anterior.

---

## 6. Deploy de Produção

```bash
export IMAGE_BACKEND="ghcr.io/marcelinosandroni/consigport-platform/backend@sha256:<digest>"
export IMAGE_CENTRAL_CONVENIOS_MOCK_API="ghcr.io/marcelinosandroni/consigport-platform/central-convenios-mock-api@sha256:<digest>"
export IMAGE_FRONTEND="ghcr.io/marcelinosandroni/consigport-platform/frontend@sha256:<digest>"
export POSTGRES_PASSWORD="<segredo do ambiente>"
export HMAC_SECRET="<segredo do ambiente>"
export MOCK_HMAC_SECRET="<segredo do ambiente>"
docker compose -f compose.production.yaml up -d --wait --wait-timeout 180
```

- **A aprovação é do ambiente, não do workflow.** O environment `production`
  tem revisor obrigatório e sem bypass de administrador.
- **A produção não aceita tag.** O `compose.production.yaml` exige as três
  referências por digest.
- **A produção não tem segredo padrão.** `POSTGRES_PASSWORD`, `HMAC_SECRET` e
  `MOCK_HMAC_SECRET` são obrigatórios.
- **O runner do GitHub é efêmero.** O host persistente de produção é dívida
  registrada no `BACKLOG.md`.

### Aprovação manual (pelo celular)

```bash
# Aprovar o deploy pendente
gh api -X POST repos/:owner/:repo/actions/runs/<run-id>/pending_deployments \
  -f environment=production -f event=approve -F state=approved

# Ver o que está esperando
gh api repos/:owner/:repo/actions/runs/<run-id>/pending_deployments \
  --jq '.[] | {environment, wait_timer, current_user_can_approve}'
```

---

## 7. Rollback

| Situação | Ação |
|---|---|
| Imagem com defeito | Republicar a tag anterior: `workflow_dispatch` em `release.yml` com a tag antiga. |
| DEV quebrado | Redisparar `cd-develop` no commit anterior; as imagens são `sha-<short>`. |
| Produção quebrada | `workflow_dispatch` em `cd-production` com a tag anterior, aprovado pelo revisor do ambiente. |
| Release errada no GitHub | Mover a tag só com o repositório em modo admin. |

> Nenhuma tag é apagada: o histórico de releases é append-only.

---

## 8. Segredos

- `GITHUB_TOKEN` publica no GHCR (`packages: write`) e lê os pacotes no deploy
  (`packages: read`).
- `HMAC_SECRET`, `MOCK_HMAC_SECRET` e as credenciais do PostgreSQL chegam por
  `/etc/consigport/dev.env` no DEV e pelo environment `production` do GitHub na
  produção; nunca ficam no workflow, no log ou no commit.
- `EC2_SSH_KEY` é a chave de deploy da VM; rotação anual ou em mudança de time.
