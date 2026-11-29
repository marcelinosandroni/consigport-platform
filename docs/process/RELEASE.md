# 🚀 Release e Entrega Contínua — ConsigPort

> Como uma tag vira imagens no GHCR e um stack em staging.
> Referências: [ADR-0006](../../docs/adr/0006-gitflow-ci-cd-docker-e-performance.md),
> [`GATES.md`](../quality/GATES.md) e [`GITFLOW.md`](./GITFLOW.md).

---

## 1. Visão Geral

```mermaid
flowchart LR
  A[Commit Conventional<br/>em main] --> B[release-please]
  B --> C[PR de release<br/>CHANGELOG]
  C --> D[Merge do PR<br/>tag vX.Y.Z]
  D --> E[publish-images<br/>GHCR]
  E --> F[deploy-staging<br/>compose.staging.yaml]
  F --> G{Aprovação<br/>manual}
  G --> H[deploy-production<br/>compose.production.yaml]
  H --> I[produção: digest]
```

- **Uma versão para a plataforma inteira.** O `release-please` roda no tipo `simple`: a
  tag `vX.Y.Z` cobre backend, mock e frontend. O manifesto começa em `0.0.0`, então a
  primeira release da plataforma é a `v0.1.0`.
- **O commit Conventional é a entrada.** `feat` sobe o minor, `fix` sobe o patch, e
  commits sem impacto de versão (`chore`, `ci`, `docs`) entram no changelog sem mover a
  versão.
- **A tag é o contrato.** Tudo que roda em staging foi publicado sob aquela tag.
- **A tag não é o suficiente: o digest é o que roda.** O ambiente de staging e o de
  produção sobem as imagens **por digest**, resolvido no momento do deploy. Uma tag que
  se move depois (uma republicação, um rebuild) não muda a stack que está no ar.
- **A produção passa por um humano.** O ambiente `production` do repositório tem
  revisor obrigatório (`marcelinosandroni`) e **sem bypass de administrador**: o job
  espera a aprovação antes de baixar qualquer imagem.

---

## 2. Configuração

| Arquivo | Papel |
|---|---|
| [`../../release-please-config.json`](../../release-please-config.json) | Tipo de release, caminho do CHANGELOG, regras de SemVer e as seções do changelog em pt-BR. |
| [`../../.release-please-manifest.json`](../../.release-please-manifest.json) | Versão corrente por pacote (`.` = plataforma). |
| [`.github/workflows/release.yml`](../../.github/workflows/release.yml) | PR de release, CHANGELOG, tag e publicação no GHCR. |
| [`.github/workflows/cd-staging.yml`](../../.github/workflows/cd-staging.yml) | Deploy de staging a partir da tag, por digest. |
| [`.github/workflows/cd-production.yml`](../../.github/workflows/cd-production.yml) | Deploy de produção a partir da tag, por digest, depois da aprovação. |
| [`../../compose.staging.yaml`](../../compose.staging.yaml) | Stack de staging com as imagens publicadas. |
| [`../../compose.production.yaml`](../../compose.production.yaml) | Stack de produção com as imagens por digest e sem segredo padrão. |
| `backend/Dockerfile`, `central-convenios-mock/Dockerfile`, `frontend/Dockerfile` | As três imagens, em build de múltiplos estágios. |

> **Sobre o `version.txt`:** a strategy `simple` do release-please atualiza um
> arquivo `version.txt` na raiz **quando ele existe**. O ConsigPort não usa esse
> arquivo — a versão da plataforma vive no
> [`.release-please-manifest.json`](../../.release-please-manifest.json) e nas
> coordenadas do `pom.xml`. O updater roda com `createIfMissing: false`, então o PR
> de release não cria o arquivo.

---

## 3. Fluxo de Release

1. **Promoção.** `develop` → `staging` → `main`, sempre por PR (ver
   [`GITFLOW.md`](./GITFLOW.md)).
2. **PR de release.** O push em `main` dispara o job `release-please`, que abre (ou
   atualiza) o PR `chore(main): release vX.Y.Z` com o CHANGELOG.
3. **Tag.** O merge desse PR cria a tag `vX.Y.Z` e a release no GitHub. Ninguém
   escreve a tag à mão: ela vem dos commits.
4. **Changelog em pt-BR.** As seções do changelog já nascem em pt-BR
   (`Funcionalidades`, `Correções`, `Integração contínua`, …) pela configuração do
   `release-please`. O texto de cada entrada vem do commit — que é em inglês por
   decisão do [ADR-0004](../../docs/adr/0004-contrato-openapi-versionamento-e-i18n.md)
   — e é **reescrito em pt-BR no PR de release**, antes do merge. É o passo que
   transforma o changelog gerado em changelog publicado.
5. **Imagens.** O push da tag dispara o job `publish-images`, que constrói e publica as
   três imagens no GHCR com as tags `vX.Y.Z`, `X.Y.Z` e `latest`. Uma pré-release
   (`v1.0.0-rc.1`) não move a `latest`. As imagens saem sempre do commit etiquetado,
   nunca da branch que disparou o workflow. O digest de cada imagem publicada aparece
   no resumo do run.
6. **Staging.** O push da tag dispara o job `deploy-staging`, que sobe
   `compose.staging.yaml` com as imagens publicadas **por digest** e exige healthcheck
   verde nos três serviços.
7. **Produção.** O mesmo push da tag dispara o job `deploy-production`, que **espera a
   aprovação manual** do ambiente `production` antes de qualquer download. Aprovado, o
   stack sobe `compose.production.yaml` com os mesmos digests — o conteúdo que foi
   aprovado em staging é o conteúdo que sobe.

### Dry-run local

```powershell
npx release-please@17.11.2 release-pr --dry-run --repo-url https://github.com/marcelinosandroni/consigport-platform
```

> O dry-run **não** cria PR, tag nem release. Ele mostra a próxima versão e o
> changelog que seriam gerados.

---

## 4. Imagens

| Imagem | Contexto de build | Runtime | Porta |
|---|---|---|---|
| `backend` | raiz do repositório (`-f backend/Dockerfile`) | `eclipse-temurin:21-jre-alpine`, usuário `consigport` | 8080 |
| `central-convenios-mock` | raiz do repositório (`-f central-convenios-mock/Dockerfile`) | `eclipse-temurin:21-jre-alpine`, usuário `consigport` | 8081 |
| `frontend` | raiz do repositório (`-f frontend/Dockerfile`) | `node:24-alpine`, usuário `node` | 5173 |

- O contexto é a **raiz** porque o reactor Maven precisa do `pom.xml` pai.
- As imagens rodam sem privilégio e trazem `HEALTHCHECK` próprio.
- O `.dockerignore` da raiz impede que `node_modules`, `target`, `dist` e a
  documentação entrem no contexto.

Build local (o mesmo que o CI usa):

```powershell
docker build -f backend/Dockerfile -t consigport-backend:local .
docker build -f central-convenios-mock/Dockerfile -t consigport-central-mock:local .
docker build -f frontend/Dockerfile -t consigport-frontend:local .
```

---

## 5. Deploy de Staging

```powershell
$env:IMAGE_TAG = "v0.1.0"
docker compose -f compose.staging.yaml up -d --wait --wait-timeout 180
curl -fsS http://localhost:8080/actuator/health
curl -fsS http://localhost:8081/actuator/health
curl -fsS -o /dev/null http://localhost:5173/
```

- `IMAGE_REPOSITORY` aponta para o repositório no GHCR; `IMAGE_TAG` escolhe a versão.
- O stack sobe PostgreSQL 16 com volume próprio (`consigport-staging-postgres-data`).
- O workflow resolve o digest de cada imagem que baixou e sobe o stack por digest
  (`IMAGE_BACKEND`, `IMAGE_CENTRAL_CONVENIOS_MOCK`, `IMAGE_FRONTEND`). O digest
  aparece no resumo do run.

## 6. Deploy de Produção

```powershell
$env:IMAGE_BACKEND = "ghcr.io/marcelinosandroni/consigport-platform/backend@sha256:<digest>"
$env:IMAGE_CENTRAL_CONVENIOS_MOCK = "ghcr.io/marcelinosandroni/consigport-platform/central-convenios-mock@sha256:<digest>"
$env:IMAGE_FRONTEND = "ghcr.io/marcelinosandroni/consigport-platform/frontend@sha256:<digest>"
$env:POSTGRES_PASSWORD = "<segredo do ambiente>"
$env:HMAC_SECRET = "<segredo do ambiente>"
$env:MOCK_HMAC_SECRET = "<segredo do ambiente>"
docker compose -f compose.production.yaml up -d --wait --wait-timeout 180
```

- **A aprovação é do ambiente, não do workflow.** O ambiente `production` tem revisor
  obrigatório e sem bypass de administrador; o job `deploy-production` espera a
  aprovação antes de baixar qualquer imagem.
- **A produção não aceita tag.** O `compose.production.yaml` exige as três
  referências por digest: sem elas o stack nem sobe.
- **A produção não tem segredo padrão.** `POSTGRES_PASSWORD`, `HMAC_SECRET` e
  `MOCK_HMAC_SECRET` são obrigatórios — os valores default do staging não existem
  aqui de propósito.
- **A Central simulada é a Central.** `CENTRAL_BASE_URL` é onde o backend procura a
  Central; apontá-la para a Central real é o que tira o mock deste arquivo.
- **O runner do GitHub é efêmero.** O deploy de produção roda no runner do GitHub
  Actions: ele prova que o conteúdo aprovado sobe saudável e vai embora com o
  runner. Um host persistente — o que seguraria os dados entre os deploys — é uma
  **dívida registrada** no `BACKLOG.md`. A aprovação, o digest e o compose são os
  mesmos em qualquer host: são as partes que esta task decide.

### Aprovação manual (pelo celular)

O job de produção fica em `Waiting for approval` — a aprovação está no ambiente,
não em segredo nenhum:

```powershell
# Aprovar o deploy pendente
gh api -X POST repos/:owner/:repo/actions/runs/<run-id>/pending_deployments \
  -f environment=production -f event=approve -F state=approved

# Ver o que está esperando
gh api repos/:owner/:repo/actions/runs/<run-id>/pending_deployments \
  --jq '.[] | {environment, wait_timer, current_user_can_approve}'
```

O ambiente `production` tem **revisor obrigatório** (`marcelinosandroni`) e
**sem bypass de administrador** (`can_admins_bypass: false`): sem a aprovação
explícita, nenhuma imagem chega à produção — nem por `workflow_dispatch`, nem
por push de tag.

---

## 7. Rollback

| Situação | Ação |
|---|---|
| Imagem com defeito | Republicar a tag anterior: `workflow_dispatch` em `release.yml` com a tag `vX.Y.Z` antiga. O job reconstrói as três imagens a partir do commit etiquetado e republica as mesmas tags no GHCR. |
| Staging quebrado | `workflow_dispatch` em `cd-staging.yml` com a tag anterior; o ambiente volta ao stack anterior. |
| Produção quebrada | `workflow_dispatch` em `cd-production.yml` com a tag anterior, **aprovado pelo revisor do ambiente**. O job resolve os digests daquela tag e sobe o stack anterior — o rollback é o mesmo caminho da promoção, com outro conteúdo. |
| Release errada no GitHub | Editar a release e mover a tag (`git tag -f vX.Y.Z <commit> && git push --force origin vX.Y.Z`) só com o repositório em modo admin. |

> Nenhuma tag é apagada: o histórico de releases é append-only, igual à trilha de
> auditoria do domínio.

---

## 8. Segredos

- `GITHUB_TOKEN` do próprio repositório publica no GHCR (`packages: write`) e lê os
  pacotes no deploy (`packages: read`).
- `HMAC_SECRET` e as credenciais do PostgreSQL chegam por variável de ambiente do
  ambiente de staging; nunca ficam no workflow, no log ou no commit.
- Os segredos de produção são os do ambiente `production` do GitHub: o workflow os
  injeta no ambiente do job e o compose exige que existam — não há valor default.
