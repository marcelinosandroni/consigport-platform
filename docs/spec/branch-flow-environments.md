# Branch Flow and Environments (Specification)

> **Status:** Approved · Implemented 2026-12-07 · **Owner:** repository owner · **Date:** 2026-12-03
> **Type:** SDD product specification (docs only — no code in this change)
>
> References: [`docs/spec/naming-domains.md`](./naming-domains.md) (names, domains, DNS, env vars) ·
> [`docs/spec/payroll-hub-panel.md`](./payroll-hub-panel.md) (the panel that lands on DEV) ·
> [`docs/process/GITFLOW.md`](../process/GITFLOW.md) (current policy — this spec supersedes §§1–3) ·
> [`docs/process/DEPLOY.md`](../process/DEPLOY.md) (current deploy — superseded for staging) ·
> [`docs/adr/0006-gitflow-ci-cd-docker-e-performance.md`](../adr/0006-gitflow-ci-cd-docker-e-performance.md) ·
> [`docs/quality/GATES.md`](../quality/GATES.md)

---

## 1. Decision

**Two long-lived branches only: `develop` and `main`. Staging is retired.**

| Aspect | Before | After |
|---|---|---|---|
| Long-lived branches | `main`, `staging`, `develop` | `main`, `develop` |
| Pre-production environment | Render staging blueprint (created/destroyed on demand) | **DEV on the EC2 VM**, standing, fed by `develop` |
| Promotion path | task → `develop` → `staging` → `main` | task → `develop` → `main` (manual gate) |
| Production release | tag pushed → auto-deploy | **owner validation → approved PR → manual deploy** (no auto-release) |
| DEV deploy | none (staging was the rehearsal) | automatic on every merge to `develop` |

Rationale: the Render staging cycle consumed the workspace's scarce free quota (one free Postgres
per workspace was the wall), needed on-demand scripts that themselves needed babysitting, and
rehearsed releases on a *different* provider than production. A standing DEV environment on the
VM — the same compose topology as production, on hardware that already exists — rehearses the real
thing for free and removes an entire branch, blueprint and workflow from the surface.

## 2. Branch model

```
        feat/42x-*  fix/…  docs/…          (task branches, short-lived, PR → develop)
             │            │
             ▼            ▼
        ┌─────────────────────────┐        CI must be green on every PR
        │        develop          │◀────── integration of approved features
        │  (DEV env on EC2 VM)    │        CD: auto-deploy to the dev domains
        └───────────┬─────────────┘
                    │  PR develop → main
                    │  ⛔ MANUAL GATE: owner explicitly validates at the dev domains
                    ▼
        ┌─────────────────────────┐        CD: manual dispatch / approval only
        │         main            │        production (Vercel + Render)
        └─────────────────────────┘
```

| Branch | Role | Protection | Deploys |
|---|---|---|---|
| `main` | Production | Protected. No direct push, no force push. Merge **only from `develop`**, via a PR that requires an approving review from the owner. | Production deploy is triggered **manually** (workflow dispatch on `cd-production`) after the merge — never by the merge itself |
| `develop` | Integration | Protected. No direct commits; PRs from task branches only. Required checks: the CI suite (lint, typecheck, unit, e2e — see [`GATES.md`](../quality/GATES.md)) | **Automatic**: every merge to `develop` runs `cd-develop`, which deploys the DEV stack to the EC2 VM and fails the run if health stays red |
| `feat/*`, `fix/*`, `docs/*`, `chore/*` | Task branches | Created from `develop`; destination PR is always `develop` | Nothing |

**Golden rule (unchanged in spirit):** no PR from a task branch to `main`, ever. And the new one:
`develop` merges into `main` **only after the owner explicitly validates** — the gate is a human
approving the PR, and the production deploy is a deliberate dispatch, not a consequence.

## 3. Flow, step by step

1. Branch off `develop` (`git switch -c feat/NNN-short-name`), work on it.
2. Open the PR to `develop`. CI runs: lint, typecheck, unit, e2e, plus the doc/spec gates — every
   job green is the merge condition (no exceptions, no "merge and fix").
3. Merge → `cd-develop` deploys to the DEV domains on the EC2 VM
   (`consigport.dev…`, `payrollhub.dev…`) and prints the health probes.
4. The owner validates on the DEV domains against the release checklist (§6).
5. PR `develop` → `main`, approved by the owner. (CI re-runs on `main` before merge.)
6. After the merge, the owner dispatches `cd-production` (production environment approval) — the
   only path to production. Rollback = dispatch again with the previous tag (§7).
7. Tag/release notes are produced by the existing release automation on `main`; the tag records
   the version, it no longer triggers the deploy.

## 4. CI/CD workflows

### 4.1 `ci.yml` — unchanged

Runs on pull requests and pushes to `develop`/`main`: lint, typecheck, unit tests, e2e, plus the
spec/doc gates. **This spec does not change CI.** Its output is the required check set that gates
merges (§2).

### 4.2 `cd-develop` — NEW (deploys DEV)

- **Trigger:** `push` to `develop` (plus `workflow_dispatch` for a manual redeploy of the same
  commit).
- **Target:** the EC2 VM over SSH.
- **Steps:** checkout → log in to GHCR → `docker compose -f compose.dev.yaml pull` →
  `up -d` → wait for the health probes of the four services (frontend, backend, mock, panel) →
  on failure, leave the previous containers running and mark the run failed (no half-deployed
  DEV).
- **Secrets:** `EC2_SSH_KEY` (deploy key for the VM user), `EC2_HOST`
  (`77.112.178.71`), `EC2_USER`. Key never leaves the runner; the VM user can run docker without
  sudo (docker group) and nothing else.
- **Artifacts:** images per commit SHA (`:sha-<short>`), so a redeploy pins exactly what CI built
  and a rollback is `up -d` with the previous SHA.

### 4.3 `cd-production` — trigger changes, mechanism stays

- **Before:** `push: tags: v*` — a tag alone shipped to production.
- **After:** `workflow_dispatch` (input: tag) **and** environment `production` with a required
  reviewer — the job waits for the owner's approval before pulling a single image.
- Everything else stays as it is: digest-pinned images, Vercel for the front, Render for the
  backend/mock, smoke checks after the deploy.

### 4.4 `cd-staging` — RETIRED (implemented)

`cd-staging.yml` was deleted, `staging` was removed from the `ci.yml` triggers,
and the staging compose/render files carry a deprecation banner. The branch
itself stays frozen in the repository as historical evidence (§5).

### 4.5 Branch protection (reference commands)

```bash
# develop: CI is the merge condition; no force push; no direct commits
gh api -X PUT /repos/marcelinosandroni/consigport-platform/branches/develop/protection \
  -F required_status_checks[strict]=true \
  -F required_status_checks[contexts][]="CI" \
  -F enforce_admins=false \
  -F restrictions=null

# main: everything above plus the owner's review as a required approval
gh api -X PUT /repos/marcelinosandroni/consigport-platform/branches/main/protection \
  -F required_status_checks[strict]=true \
  -F required_status_checks[contexts][]="CI" \
  -F enforce_admins=false \
  -F required_pull_request_reviews[dismiss_stale_reviews]=true \
  -F required_pull_request_reviews[require_code_owner_reviews]=true \
  -F restrictions=null
```

> Note carried over from the current docs: protection rules are applied when the workflow changes
> are live; until then, the discipline is procedural and enforced by the owner's reviews.

## 5. Staging deprecation (ordered steps)

The goal: staging costs nothing, deploys nothing and endangers nothing, without rewriting history.

1. **Freeze the branch.** No new commits to `staging`; merge into `develop` anything still living
   only there (`git switch staging && git log --oneline develop..staging` — if empty, nothing to
   rescue). Set the branch read-only by policy (no PRs target it).
2. **Destroy the resources.** Run `scripts/render-staging-down.sh` (idempotent) to delete the
   staging services; the Supabase staging project is paused or deleted by the owner so its free
   quota stops accruing. Record the deletion in [`DEPLOY.md`](../process/DEPLOY.md) with the date.
3. **Retire the deploy path.** Delete `.github/workflows/cd-staging.yml`, the `staging` GitHub
   Environment, the Vercel Preview variables that pointed at the staging API
   (`VITE_API_BASE_URL`), and the blueprint references in the docs. Keep
   `render.staging.yaml` and `compose.staging.yaml` on disk with a deprecation banner for one
   release, then delete them in a `chore` commit — the history in git is the archive.
4. **Keep the branch.** `staging` stays in the repo as a frozen historical branch (no protection
   change, no deletion): deleting it would erase the audit trail of what was homologated there.
5. **Docs.** [`GITFLOW.md`](../process/GITFLOW.md) and [`DEPLOY.md`](../process/DEPLOY.md) are
   rewritten as follow-up `docs` commits to match this spec; this document is the source of truth
   until then.

## 6. Release checklist (the manual gate)

The owner promotes `develop` → `main` only after every box is checked at the **DEV domains**:

- [ ] CI green on `develop`: lint, typecheck, unit, e2e, spec/doc gates.
- [ ] `cd-develop` run for this exact SHA is green (four health probes).
- [ ] Smoke at `consigport.dev.marcelinosandroni.com`: guided flow end-to-end (opt-in → agenda →
      portability → confirmation → audit trail) with the happy-path beneficiary.
- [ ] Failure drills at `payrollhub.dev.marcelinosandroni.com`: forced `500`, forced timeout,
      margin rejection, sleeping mode — each answered visibly and recoverably by the UI.
- [ ] Chaos console left clean (all toggles off, or explicitly documented if a demo needs one on).
- [ ] Contract gates: Spectral, `oasdiff` vs `main`, Schemathesis — no breaking change.
- [ ] `README`/docs changes, if any, reviewed.
- [ ] PR `develop` → `main` approved by the owner.
- [ ] After merge: `cd-production` dispatched by the owner; smoke against the production domains;
      production hostnames confirmed (see [`naming-domains.md`](./naming-domains.md)).

## 7. Rollback

- **DEV:** redeploy the previous SHA — `compose.dev.yaml` pins images by SHA, so the rollback is a
  `cd-develop` dispatch of the known-good commit, not a git revert.
- **Production:** dispatch `cd-production` with the previous tag — digests are pinned, so the
  previous content comes back exactly as approved.
- Git-level: `git revert` on `main` only as the very last resort, with an ADR note, because it
  moves `develop` and `main` apart again.

## 8. Open questions

| Question | Position |
|---|---|
| Who holds `EC2_SSH_KEY`? | Owner generates the deploy key on the VM, adds the public key to the VM user, stores the private key as a repository secret. Rotation: yearly or on team change. |
| DEV Postgres on the VM — backups? | No. DEV data is disposable; the schema is recreated by Flyway on boot. If a demo needs persistence, that is a task, not an accident. |
| Should `cd-develop` also run on `main`? | No. `main` is production; the VM never runs production code. |
| Release-please tag still created? | Yes — on merges to `main`, for versioning and changelog. It no longer deploys anything; the deploy is the owner's dispatch. |

## 9. Regras de negócio (BR-BF-xx)

- **BR-BF-01** — Apenas dois branches longos vivem: `develop` (integração) e `main` (produção); `staging` está aposentado (congelado como histórico, sem novos commits).
- **BR-BF-02** — Branches de task (`feat/*`, `fix/*`, `docs/*`, `chore/*`) abrem PR sempre para `develop`; nunca PR de task direto para `main`.
- **BR-BF-03** — `develop` → `main` somente após validação do owner nos domínios DEV e PR aprovado pelo owner; o deploy de produção é um dispatch manual (`cd-production`), nunca consequência do merge.
- **BR-BF-04** — Todo merge em `develop` dispara `cd-deploy` automático na VM; se a saúde ficar vermelha, os containers anteriores permanecem em execução (sem deploy parcial).
- **BR-BF-05** — Rollback em DEV = redeploy do SHA anterior; rollback em produção = dispatch `cd-production` com a tag anterior (digests fixos).

## 10. Critérios de aceitação (release gate — checklist do §6)

- **AC-BF-01** — CI verde em `develop`: lint, typecheck, unit, e2e e gates de spec/docs.
- **AC-BF-02** — `cd-deploy` verde para o SHA exato (quatro health probes: frontend, backend, mock, panel).
- **AC-BF-03** — Smoke em `consigport.dev.marcelinosandroni.com` end-to-end (opt-in → agenda → portabilidade → confirmação → trilha) com o beneficiário do caminho feliz.
- **AC-BF-04** — Drills de falha em `payrollhub.dev.marcelinosandroni.com` (500 forçado, timeout, rejeição por margem, modo dormindo) respondendo de forma visível e recuperável pela UI.
- **AC-BF-05** — Console de caos limpo (todos os toggles desligados, ou explicitamente documentados se uma demo exigir um ligado).
- **AC-BF-06** — Gates de contrato: Spectral, `oasdiff` vs `main`, Schemathesis — sem breaking change.
- **AC-BF-07** — PR `develop` → `main` aprovado pelo owner; após o merge, `cd-production` disparado pelo owner e smoke contra os domínios de produção.

## 11. Fluxo de dados (promoção)

```text
task branch ── PR ──► develop ── CI verde ──► cd-deploy automático (VM, ambiente DEV)
                                   │
                                   ▼ (owner valida nos domínios dev)
                         PR develop → main ── aprovação do owner ──► merge
                                   │
                                   ▼ (owner dispara)
                         cd-production (dispatch + aprovação de ambiente)
                                   │
                                   ▼
                              Produção (Vercel + Render)
```

## 12. Rastreabilidade

- Origem: aposentadoria do staging (quota de free tier) e substituição por DEV permanente na EC2 VM; depende de `naming-domains.md` (domínios, env vars, DNS) e `payroll-hub-panel.md` (panel em DEV).
- Contrato de implementação consolidado em `docs/contratos/implementacao.md` (§3.7).