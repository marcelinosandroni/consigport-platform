# Validação Técnica — ConsigPort

Decisões validadas: (D1) migração frontend npm → pnpm; (D2) infra Render staging (`render.staging.yaml`); (D3) fluxo de branches `develop → main` (release somente após aprovação); (D4) arquitetura Vite RSC + Spring Boot + mock central.

---

## Meta

| Campo | Valor |
|---|---|
| Repositório | `marcelinosandroni/consigport-platform` |
| Worktree | `/home/ec2-user/consigport-worktrees/role-arquiteto` |
| Branch | `role/arquitetura-validacao` |
| Commit base | `b1d1b05` (ponta de `develop`, sincronizada com `origin/develop`) |
| Autor | Hermes Agent — Arquiteto de Software (modelo `nvidia/nemotron-3.5-super-vl-120b-a12b`) |
| Data | 2026-12-03 (conforme contexto do ambiente) |
| Status | Entregue para revisão via PR em `develop` — **sem merge em `main`** |
| Entregável | `docs/architecture/validacao-tecnica.md` |

## Fontes de verdade consultadas

- `docs/spec/branch-flow-environments.md` — modelo de branches, ambientes, aposentadoria do staging, release checklist (§6)
- `docs/spec/naming-domains.md` — nomes, domínios (`.dev.marcelinosandroni.com` = DEV na EC2), regra de nomeação (sem sufixos `-stg`)
- `docs/architecture/ARCHITECTURE_AND_TRACEABILITY.md` + `traceability-matrix.html` — topologia, ADRs, rastreabilidade REST-01/REST-02
- `docs/adr/0001-…0006.md` — decisões arquiteturais (hexagonal/DDD/ACL, HMAC/idempotência, assincronismo, contrato OpenAPI, frontend RSC, Gitflow/CI/CD)
- `docs/process/GITFLOW.md` e `docs/process/DEPLOY.md` — política vigente (desatualizada vs. spec acima; o spec já prevê sua reescrita)
- `.github/workflows/ci.yml`, `cd-staging.yml`, `cd-production.yml` — CI/CD reais
- `render.yaml`, `render.staging.yaml`, `compose.{production,staging}.yaml` — blueprints e composes
- `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.ts`, `frontend/src/framework/entry.ssr.tsx`
- `SDD/specs/PLAN.md`, `SDD/specs/ROADMAP.md`, `SDD/APP-STACK.md`

Método: leitura dos artefatos acima, confronto com o SDD, e **prova de execução real** do `pnpm install` (pnpm 12.15.0, disponível no ambiente) sobre `frontend/`.

---

## 1. Validação por decisão

### D1 — Migração frontend npm → pnpm (`packageManager`, lockfile, CI)

**Estado atual: NÃO IMPLEMENTADO.**

Evidências colhidas:

- `frontend/package.json` **não possui** a chave `packageManager`.
- `frontend/package-lock.json` está presente (~217 KB, npm); `frontend/pnpm-lock.yaml` **não existe**.
- `.github/workflows/ci.yml`: os jobs `frontend`, `e2e` e `security` usam `cache: npm`, `cache-dependency-path: frontend/package-lock.json`, `npm ci --prefix frontend` e `npm install --global npm@12.0.2`; `cd-production.yml` também usa npm.
- A branch `feat/infra-pnpm-migration` existe, mas `git diff develop..feat/infra-pnpm-migration` está **vazio**: a migração não saiu do papel (mesmo commit de `develop`).

**Prova de execução real:** rodei `pnpm install` (pnpm 12.15.0) em `frontend/`. O grafo de dependências resolve e os pacotes instalam, mas o comando falha com:

```
Error: ERR_PNPM_IGNORED_BUILDS
  Ignored build scripts: esbuild@0.28.2, msw@2.15.0
```

O campo npm-specific `allowScripts` de `package.json` (esbuild@0.28.2) **não tem efeito no pnpm**. `msw@2.15.0` (dependência de teste do vitest) exige o `postinstall` do `mock-service-worker`. Sem ajuste, o CI com `pnpm install` fica vermelho.

**Veredito:** decisão de arquitetura **adequada** (pnpm é o padrão da casa — store global compartilhada, menos disco, lockfile determinístico; veja `projeto-controle-ativos`), mas a **execução está pendente** e com um bloqueio concreto já identificado.

**Riscos:**

1. CI vermelho imediatamente após a troca, se `package-lock.json` for removido sem criar `pnpm-lock.yaml` e sem ajustar o CI.
2. Duplicação de lockfiles no repositório se ambos permanecerem.
3. Drift de versões entre desenvolvedores e CI por falta de `packageManager` pinado.
4. `msw` sem `postinstall` quebra os testes de unidade (`vitest`) que dependem do mock-service-worker.

**Recomendações (em ordem):**

1. Adicionar `"packageManager": "pnpm@12.15.0"` a `frontend/package.json`.
2. Criar `frontend/.npmrc` com `allowed-build-scripts=esbuild@0.28.2 msw@2.15.0` (ou remover o `allowScripts` do npm e documentar a exigência do pnpm).
3. Gerar `frontend/pnpm-lock.yaml` com `pnpm install` e remover `frontend/package-lock.json`.
4. Atualizar `ci.yml`: substituir `cache: npm` + `package-lock.json` por cache do `pnpm-store` (`cache: pnpm` ou cache de diretório do store), `pnpm install --frozen-lockfile`, pinar pnpm (Corepack ou `npm i -g pnpm@12.15.0`); manter `NODE_VERSION: '24'`. Aplicar o mesmo em `e2e` e `security`.
5. Validar localmente antes do merge: `pnpm install`, `pnpm run typecheck`, `pnpm run test:unit`, `pnpm run build`.

---

### D2 — Infra Render staging (`render.staging.yaml`, branch, domínios `.dev.marcelinosandroni.com`)

**Estado atual: implementado, mas em divergência com o SDD em quatro pontos.**

`render.staging.yaml` (raiz do repositório) define dois serviços Docker no Render (plano free, região ohio): `consigport-api-stg` e `consigport-central-mock-stg`, ambos lendo do **branch `staging`**, health check `/actuator/health`, `SERVER_PORT=10000`, `HMAC_SECRET` herdado via `fromService` da api-stg, `CENTRAL_BASE_URL` apontando para a URL pública do mock (plano free não recebe tráfego da rede privada), e `CORS_ALLOWED_ORIGINS` com o alias estável do preview da Vercel do branch `staging`. A seção `databases:` foi removida; credenciais do Postgres (pooler Supabase IPv4, usuário `postgres.<id>`) são injetadas via API do Render a partir de `~/.consigport-staging-supabase.env` (modo 600, nunca no repositório nem no chat). Scripts `scripts/render-staging-up.sh` / `render-staging-down.sh` sobem e destroem a stack (up em duas passadas; down idempotente).

**Confronto com o SDD:**

| Item | O que o SDD diz | O que `render.staging.yaml` faz | Conformidade |
|---|---|---|---|
| Branch do pré-produção | Staging aposentado; DEV alimentado por `develop` na EC2 VM (`branch-flow-environments.md` §2, §5) | `branch: staging` | ✗ Não conforme |
| Sufixos de recurso | Nomes novos **não** levam `-stg` / `-staging` / `hmg` (`naming-domains.md` §2) | `consigport-api-stg`, `consigport-central-mock-stg` | ✗ Não conforme |
| Domínios `.dev.marcelinosandroni.com` | DEV na EC2 VM (cloudflared/nginx), **não** Render (`naming-domains.md` §3) | Arquivo não referencia os domínios `.dev`; o preview da staging usa subdomínio `.vercel.app` | ✗ Divergente (domínio de homologação não é o `.dev`) |
| Ciclo de vida do blueprint | Manter com banner de depreciação por uma release, depois deletar em `chore`; `staging` fica como branch histórica congelada (`branch-flow-environments.md` §5) | Arquivo mantido ativo, sem banner de depreciação | ✗ Não conforme |
| Postgres free | Um por workspace, ocupado pela produção; ciclo real de 30/11/2026 encerrou com `state=error` / `paused` (`DEPLOY.md`, "parede do plano free") | Blueprint staging tenta `databases:` ou depende de banco externo injetado via API | ⚠ Fracasso medido em produção |

**Veredito:** o blueprint está **tecnicamente válido para homologação on-demand no Render**, mas **não conforme com o SDD**, que aposentou o staging e definiu `.dev.marcelinosandroni.com` como DEV na EC2 VM, não no Render.

**Riscos:**

1. Consumo da cota compartilhada de 750 h/workspace/mês (produção + staging concorrem).
2. Sync do blueprint pausada/erro enquanto a produção ocupar a vaga do Postgres free do Render (já ocorrido: `state=error`).
3. Recursos órfãos no Render se o `down` não for executado após cada ciclo de homologação.
4. Dupla manutenção de infra (`render.yaml` + `render.staging.yaml` + `cd-staging.yml` + `cd-develop` ainda inexistente).

**Recomendações:**

1. Aposentar `render.staging.yaml` conforme `branch-flow-environments.md` §5: adicionar banner de depreciação agora, mantê-lo por uma release, e deletá-lo em um commit `chore` depois (o histórico do Git é o arquivo).
2. Manter o branch `staging` como histórico congelado (não deletar — rastreabilidade de auditoria do homologado); não aceitar novos PRs nele.
3. Se o responsável quiser manter um blueprint on-demand de homologação no Render: repointar `branch: staging` → `branch: develop`, remover sufixos `-stg` (conflito direto com a regra de nomeação), documentar janela on-demand com `down` após uso, e esclarecer que `.dev.marcelinosandroni.com` resolve na EC2 VM, nunca no Render.
4. Até a decisão, não manter stack staging sempre ligada nem criar novos blueprints no Render.

---

### D3 — Fluxo de branches `develop → main` (release somente após aprovação)

**Estado atual: especificado e conforme em princípio; proteções técnicas pendentes de aplicação.**

`docs/spec/branch-flow-environments.md` define o modelo alvo:

- Duas branches longas apenas: `develop` (integração, DEV na EC2 VM) e `main` (produção).
- `develop` protegida: PRs apenas de branches de task (`feat/*`, `fix/*`, `docs/*`, `chore/*`); CI verde como condição de merge (sem exceções, sem "merge and fix").
- `main` protegida: merge **apenas de `develop`**, via PR com aprovação do owner (revisão exigida).
- Release = validação do owner nos domínios `.dev` (checklist §6: CI verde, `cd-develop` verde na SHA exata, smoke end-to-end, failure drills, chaos console limpo, gates de contrato) → PR `develop → main` aprovado pelo owner → dispatch manual de `cd-production` (`workflow_dispatch` + environment `production` com required reviewer). **Não há auto-release por tag.**
- Rollback: redeploy da SHA/tag anterior (digests pinados).

**Gaps de documentação e governança:**

- `docs/process/GITFLOW.md` ainda descreve o modelo antigo (`main ← staging ← develop`) e `docs/process/DEPLOY.md` ainda descreve o staging ativo. O spec já prevê a reescrita de ambos como follow-up docs (`branch-flow-environments.md` §5).
- As regras de proteção via `gh api` estão documentadas (`GITFLOW.md` §4; `branch-flow-environments.md` §4.5), mas estão **desativadas por decisão do responsável** (`GITFLOW.md`, nota de fase). Até serem aplicadas, a vigência é procedural (revisões do owner nos PRs).
- `cd-staging.yml` ainda existe no repositório (deve ser deletado com a aposentadoria do staging, spec §5).

**Veredito: CONFORME** com o princípio "release somente após aprovação". Pendente: aplicar proteções via API do GitHub e reescrever `GITFLOW.md`/`DEPLOY.md`.

**Riscos:**

1. Enquanto a proteção de branches está desativada, não há bloqueio técnico contra push direto ou merge sem revisão do owner.
2. PR `develop → main` poderia ser mergado sem a validação nos domínios `.dev` se a disciplina procedural não for respeitada.
3. Nenhum: deploy de produção não é disparado por push de tag (já é `workflow_dispatch` + aprovação — correto).

**Recomendações:**

1. Aplicar proteções via `gh` (`branch-flow-environments.md` §4.5): `develop` — CI obrigatório + strict + sem force push; `main` — CI obrigatório + aprovação do owner + `dismiss_stale_reviews` + `require_code_owner_reviews`.
2. Reescrever `GITFLOW.md` e `DEPLOY.md` conforme o spec (follow-up docs).
3. Manter o checklist de release (§6) como porta de entrada obrigatória do PR `develop → main`.

---

### D4 — Arquitetura Vite RSC + Spring Boot + mock central

**Estado atual: CONFORME com o SDD e os ADRs; verificado no código.**

Evidências:

- `docs/architecture/ARCHITECTURE_AND_TRACEABILITY.md`, seção REST-02: frontend React 19.2 + Vite RSC + Tailwind 4, **sem Next.js**, streaming SSR e hidratação leve. Rastreado na matriz de rastreabilidade (`traceability-matrix.html`).
- `frontend/vite.config.ts`: plugin `@vitejs/plugin-rsc`; nitro é adicionado **apenas sob `VERCEL === '1'`** (Build Output API do Vercel); fora da Vercel (Docker, preview local, CI) o caminho não muda.
- `frontend/src/framework/entry.ssr.tsx` exporta `default { fetch }` delegando ao entry RSC (`rscEntryModule.default.fetch(request)`) — requisito do Nitro com `serverHandler: false`; sem ele, toda requisição na Vercel 500s. Verificado no código.
- Backend: Java 21 + Spring Boot 3.5.x, arquitetura hexagonal + DDD + ACL, porta 8080 (`ADR-0001` a `0004`, `REST-01` da matriz).
- Mock central: `central-convenios-mock-api/`, Java 21, estado em memória, porta 8081, contrato pt-BR, HMAC-SHA256 compartilhado com o backend via `fromService` (`render.yaml`, `render.staging.yaml`) — `REST-01` da matriz.

**Veredito: CONFORME.**

**Riscos:**

1. Variáveis `VITE_*` são assinadas no build do Vite: mudar a URL da API exige **redeploy** do front, não reconfiguração a quente.
2. Render free: spin-down após 15 min ocioso (wake ~1–2 min ou mais), 512 MB por serviço, um Postgres free por workspace (ocupado pela produção). O front já trata o despertar como estado de UX (banner, ETA aprendido — tarefas 5.2–5.5 do backlog).
3. Mock no plano free não recebe rede privada: chamada pública com HMAC (já mitigado em `render.yaml` e `render.staging.yaml`).
4. Conexão direta ao Supabase é **IPv6-only** (verificado em 01/12/2026 via `getaddrinfo`); Render não tem egresso IPv6 → uso obrigatório do pooler IPv4 com usuário `postgres.<id>` (já aplicado nos blueprints).
5. `entry.ssr.tsx` é ponto único de falha do SSR na Vercel: se deixar de exportar o handler `fetch`, todo o front retorna 500.

**Recomendações:**

1. Manter a stack como está; não introduzir Next.js.
2. Documentar o wake UX do free tier e o contrato HMAC entre backend e mock central.
3. Manter pooler Supabase IPv4 + usuário `postgres.<id>`; nunca colocar credenciais na autoridade da URL JDBC.
4. Guardar `entry.ssr.tsx` com regressão de contrato (o handler `fetch` é obrigatório para o Nitro na Vercel).
5. Após a migração pnpm (D1), revalidar `pnpm run build` e `VERCEL=1 pnpm run build`.

---

## 2. Conformidade com o SDD (resumo)

| Decisão / item | Referência SDD | Estado observado | Conformidade |
|---|---|---|---|
| D1 — npm → pnpm | `SDD/APP-STACK.md`; `projeto-controle-ativos` (pnpm padrão) | Não implementado (branch `feat/infra-pnpm-migration` vazia) | Pendente de execução; pré-requisitos listados em §1.1 |
| D2 — Render staging | `branch-flow-environments.md` §2, §5; `naming-domains.md` §2, §3 | Blueprint ativo com `branch: staging`, sufixos `-stg`, sem banner de depreciação | ✗ Não conforme em 4 pontos |
| D3 — Fluxo `develop → main` | `branch-flow-environments.md` §2–§6 | Especificado; proteções via `gh` documentadas mas desativadas | ✔ Conforme em princípio; pendente aplicação de proteções |
| D4 — Stack Vite RSC + Spring Boot + mock | `ARCHITECTURE_AND_TRACEABILITY.md`; `ADR-0001…0005`; `REST-01/02` | Implementado e verificado (incluindo `fetch` handler do entry SSR) | ✔ Conforme |
| Domínios `.dev.marcelinosandroni.com` | `naming-domains.md` §3 | Definidos como DEV na EC2 VM (não Render) | ✔ Conforme no spec; `render.staging.yaml` não deve referenciá-los |

---

## 3. Riscos consolidados

| # | Risco | Decisão | Prob. | Impacto | Mitigação |
|---|---|---|---|---|---|
| R1 | CI vermelho após trocar npm por pnpm | D1 | Alta | Alta | `.npmrc` com `allowed-build-scripts`; `pnpm install --frozen-lockfile` no CI; remover `package-lock.json` |
| R2 | Consumo da cota de 750 h/workspace/mês do Render free | D2 | Média | Alta | Aposentar staging; stack nasce e morre por comando; `down` após cada homologação |
| R3 | Sync do blueprint pausada (um Postgres free por workspace, ocupado pela produção) | D2 | Média | Média | Banco externo (Supabase pooler) já injetado via API; não recriar `databases:` no staging |
| R4 | Recursos órfãos no Render após ciclos de staging | D2 | Média | Média | `render-staging-down.sh` idempotente; sempre rodar após homologar |
| R5 | Push direto ou merge sem revisão do owner (proteção desativada) | D3 | Média | Alta | Aplicar proteções via `gh`; checklist de release (§6) como porta procedural |
| R6 | Deploy de produção automático por tag | D3 | Baixa | Alta | Já mitigado: `cd-production` é `workflow_dispatch` + environment com required reviewer |
| R7 | Variáveis `VITE_*` exigem redeploy do front | D4 | Baixa | Baixa | Documentado; agrupar mudanças de URL de API em um único deploy |
| R8 | `entry.ssr.tsx` deixar de exportar handler `fetch` (500 geral na Vercel) | D4 | Baixa | Alta | Regressão de contrato no entry SSR; não alterar sem revisão de arquitetura |
| R9 | Wake do free tier (spin-down 15 min) percebido como falha | D4 | Média | Média | Wake UX já especificado (banner, ETA aprendido, fila de reexecução — backlog 5.2–5.5) |

---

## 4. Recomendações prioritárias

1. **D2 — Aposentar `render.staging.yaml`** conforme `branch-flow-environments.md` §5: banner de depreciação imediato; deleção em commit `chore` após uma release. Manter branch `staging` como histórico congelado. (Arquivo: `render.staging.yaml`; prazo: esta release.)
2. **D3 — Aplicar proteções de branch via `gh`** (`branch-flow-environments.md` §4.5) em `develop` e `main`. (Prazo: antes do próximo merge em `main`.)
3. **D3 — Reescrever `GITFLOW.md` e `DEPLOY.md`** conforme o spec (follow-up docs). (Prazo: próxima sprint de docs.)
4. **D1 — Executar migração npm → pnpm**: `packageManager` em `package.json`, `.npmrc` com `allowed-build-scripts`, `pnpm-lock.yaml`, remoção de `package-lock.json`, CI atualizado. (Arquivo: `frontend/`, `.github/workflows/ci.yml`; prazo: próxima feature.)
5. **D4 — Manter stack e guardas**: regressão de contrato em `entry.ssr.tsx`; pooler Supabase IPv4 + `postgres.<id>`; wake UX do free tier documentado. (Sem ação de código imediata.)

---

## 5. Confirmação de conformidade

Validei as quatro decisões técnicas contra o SDD, os ADRs, os blueprints de Render, os workflows de CI/CD e o manifesto do frontend, com prova de execução real do `pnpm install`.

- **D4 (arquitetura Vite RSC + Spring Boot + mock central):** conforme com o SDD e com os ADRs; não há ação de código obrigatória.
- **D3 (fluxo `develop → main`, release somente após aprovação):** conforme em princípio; o release está condicionado à aprovação do owner e a um dispatch manual de produção. Pendente: aplicar proteções via API do GitHub e reescrever `GITFLOW.md`/`DEPLOY.md`.
- **D1 (migração npm → pnpm):** decisão adequada, **não implementada**. A prova de execução mostrou bloqueio real (`ERR_PNPM_IGNORED_BUILDS` por `allowScripts` do npm ser ineficaz no pnpm), que deve ser resolvido com `.npmrc` antes de qualquer CI usar pnpm.
- **D2 (infra Render staging):** tecnicamente válido como blueprint on-demand, mas **não conforme com o SDD**, que aposenta o staging (`branch-flow-environments.md` §5), veda sufixos `-stg` (`naming-domains.md` §2) e define `.dev.marcelinosandroni.com` como DEV na EC2 VM, não no Render (`naming-domains.md` §3). Recomendo a aposentadoria do `render.staging.yaml` conforme spec.

Este laudo é o único artefato da branch `role/arquitetura-validacao`. Não há merge em `main` neste escopo; o destino é PR para `develop` com revisão do responsável.

---

Assinado,

Hermes Agent — Arquiteto de Software, ConsigPort
2026-12-03
