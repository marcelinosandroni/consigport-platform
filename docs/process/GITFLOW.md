# 🔀 Política de Branches e Gitflow — ConsigPort

> Guia operacional de branches, governança de commits, isolamento por Git Worktrees e promoção de releases no ConsigPort.
> Referências: [ADR-0006](../../docs/adr/0006-gitflow-ci-cd-docker-e-performance.md), [`branch-flow-environments.md`](../spec/branch-flow-environments.md) e [`GATES.md`](../quality/GATES.md).

---

## 1. Visão Geral da Topologia de Branches

O ConsigPort usa **dois branches longos**:

```mermaid
gitGraph
   commit id: "Initial Commit"
   branch develop
   checkout develop
   commit id: "Integração"
   branch feat/00X-task
   checkout feat/00X-task
   commit id: "feat: entrega"
   checkout develop
   merge feat/00X-task id: "PR → develop"
   commit id: "CD Develop (DEV na VM)"
   checkout main
   merge develop id: "Release (pedido explícito do owner)"
```

- `develop` é a linha de integração e o que roda no ambiente **DEV**.
- `main` é produção. Recebe `develop` **somente quando o owner pede uma release**.
- `staging` está **aposentado** (branch congelado como histórico; nenhum workflow o usa).

---

## 2. Papel de Cada Branch

| Branch | Papel | Proteção / Política | Destino de Merge |
|---|---|---|---|
| **`main`** | **Produção estável** | Protegida. Sem push direto. Recebe apenas `develop`, por PR aprovado pelo owner. | Deploy de produção por `workflow_dispatch` (`cd-production`), nunca automático. |
| **`develop`** | **Integração + DEV** | Protegida. Nunca recebe commits diretos: só PR de branches de task. CI é a condição de merge. | Merge em `main` somente em release solicitada. |
| **`feat/*`** `fix/*` `docs/*` `chore/*` `role/*` | **Branches atômicas** | Criadas de `develop`; PR sempre para `develop`. | `develop`. |

> 🛑 **REGRAS DE OURO**
> 1. Nunca abrir PR de branch de task para `main`.
> 2. **Agentes de IA atuam apenas na `develop`.** Criar branch de task a partir dela e abrir o PR contra ela.
> 3. **`main` só recebe release quando o owner pedir expressamente.** Sem pedido, nenhum agente faz merge, tag ou deploy de produção.
> 4. Todo merge em `develop` dispara o `cd-develop` (build das imagens `sha-<short>` + deploy no DEV).

---

## 3. Fluxo, passo a passo

1. Atualizar `develop` e criar a branch da task:
   ```bash
   git switch develop
   git pull origin develop
   git switch -c feat/00X-nome-da-task
   ```
2. Implementar, testar e colar a evidência (ver `SDD/AGENTS.md` §4).
3. Commitar no padrão Conventional Commits (§5) e abrir o PR **para `develop`**:
   ```bash
   git push -u origin feat/00X-nome-da-task
   gh pr create --base develop --head feat/00X-nome-da-task
   ```
4. CI verde é a condição de merge: `docs`, `backend`, `mock`, `frontend`, `mock-web`, `contracts`, `compose`, `smoke`, `e2e`, `e2e-mock-web`, `k6-smoke`, `security`.
5. Merge em `develop` → `cd-develop` publica as imagens `sha-<short>` e sobe o DEV na VM.
6. O owner valida o fluxo nos domínios DEV (`consigport.dev…`, `payrollhub.dev…`).
7. **Somente se o owner pedir a release:** PR `develop` → `main`, aprovado pelo owner.
8. Após o merge em `main`, o owner dispara `cd-production` (workflow_dispatch + aprovação do environment `production`). A tag registra a versão; ela não faz deploy.

### 3.1 Modo concorrente: Git Worktrees

Worktrees são para **múltiplos agentes em paralelo**, para que um não sobrescreva o estado do outro:

```bash
git worktree add ../consigport-task-0.X -b feat/00X-nome-da-task develop
cd ../consigport-task-0.X
# ... trabalhar, testar, commitar ...
cd ../consigport-platform
git worktree remove ../consigport-task-0.X
git branch -d feat/00X-nome-da-task
```

---

## 4. Proteção de Branches via GitHub CLI (`gh`)

```bash
# develop: CI é a condição de merge; sem force push; sem commit direto.
gh api -X PUT /repos/marcelinosandroni/consigport-platform/branches/develop/protection \
  -F required_status_checks[strict]=true \
  -F required_status_checks[contexts][]="CI" \
  -F enforce_admins=false \
  -F restrictions=null

# main: tudo acima + revisão obrigatória do owner.
gh api -X PUT /repos/marcelinosandroni/consigport-platform/branches/main/protection \
  -F required_status_checks[strict]=true \
  -F required_status_checks[contexts][]="CI" \
  -F enforce_admins=false \
  -F required_pull_request_reviews[dismiss_stale_reviews]=true \
  -F required_pull_request_reviews[require_code_owner_reviews]=true \
  -F restrictions=null
```

> Enquanto a proteção não estiver ativa no GitHub, a disciplina é procedural e
> garantida pela revisão do owner.

---

## 5. Padrão de Commits

Conventional Commits, em inglês:

* `feat(scope)`: nova funcionalidade.
* `fix(scope)`: correção de defeito.
* `refactor(scope)`: refatoração sem mudança de comportamento.
* `test(scope)`: testes.
* `docs(scope)`: documentação e especificações.
* `chore(scope)`: build, configuração e ferramentas.
* `perf(scope)` `style(scope)` `build(scope)` `ci(scope)`: conforme o caso.

Formato: `type(scope): descrição. (Agent: <Tool> - <Model>)`.

---

## 6. Versionamento e Release

- `release-please` gera changelog e tag **em `main`**, a partir dos Conventional Commits.
- A tag é registro de versão; o deploy de produção é o `cd-production` disparado pelo owner.
- **Nenhum agente cria tag ou promove `main` sem pedido explícito do owner.**

---

## 7. Rollback

- **DEV:** redisparar `cd-develop` no commit anterior (as imagens são `sha-<short>`).
- **Produção:** disparar `cd-production` com a tag anterior (imagens por digest).
- `git revert` em `main` apenas como último recurso, com nota em ADR — ele afasta `develop` e `main`.
