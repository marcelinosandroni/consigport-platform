# Naming and Domains — Payroll Hub (Specification)

> **Status:** Proposed · **Owner:** repository owner · **Date:** 2026-12-03
> **Type:** SDD product specification (docs only — no code in this change)
>
> References: [`docs/spec/payroll-hub-panel.md`](./payroll-hub-panel.md) (the panel this names) ·
> [`docs/spec/branch-flow-environments.md`](./branch-flow-environments.md) (branches and environments) ·
> [`docs/process/DEPLOY.md`](../process/DEPLOY.md) (current deployment) ·
> [`docs/adr/0006-gitflow-ci-cd-docker-e-performance.md`](../adr/0006-gitflow-ci-cd-docker-e-performance.md) ·
> [`SDD/APP-STACK.md`](../../SDD/APP-STACK.md)

---

## 1. Purpose and scope

Two decisions, one artifact:

1. **Naming** — the simulated Central de Convênios is productized as **Payroll Hub**. This spec
   fixes every name derived from that decision (services, containers, images, env vars, domains)
   so no implementation task has to invent one.
2. **Domains** — the public map of the platform across the two environments that survive the
   branch-flow change ([`branch-flow-environments.md`](./branch-flow-environments.md)): **production**
   (Vercel + Render, as today) and **DEV** (the EC2 VM, replacing Render staging).

Out of scope: the production backend's own hostname strategy (it stays on the Render hostname for
now — see open questions) and anything touching the pt-BR business contract.

## 2. Naming decision

**The simulated Central is called PAYROLL HUB.** "Central de Convênios mock" is retired from every
product-facing surface. The backend contract it serves stays pt-BR and stays faithful to the
challenge — the rename is of the **product**, not of the simulated external system's dialect.

| Layer | Old name | New name | Rule |
|---|---|---|---|
| Product | Central de Convênios (mock) | **Payroll Hub** | Every heading, README paragraph, demo line and UI label |
| Repo module | `central-convenios-mock-api/` | `central-convenios-mock-api/` (unchanged in this phase) | Module rename is mechanical and deferred to its own task; the product name carries the meaning meanwhile |
| Java package | `br.com.consigport.central` | unchanged | Contract class names stay aligned with the pt-BR contract |
| Container / compose service | `consigport-central-convenios-mock-api` | `payroll-hub-mock` (DEV + local), production Render service keeps its current name | New DEV deployments use the new name; production is not renamed by this spec |
| Image | `ghcr.io/…/central-convenios-mock-api` | `ghcr.io/marcelinosandroni/consigport-platform/payroll-hub-mock` (DEV tag stream) | Name and namespace normalized to the product |
| Panel service | — | `central-convenios-mock-web` (container, compose service, image `…/central-convenios-mock-web`) | New; see [`payroll-hub-panel.md`](./payroll-hub-panel.md) |
| Operator UI (unchanged) | ConsigPort | ConsigPort | No rename: Payroll Hub is the *simulated counterpart*, not the platform |

Naming rules for anything created later:

- Product names are two words, lowercase in code (`payroll-hub`), title case in prose
  ("Payroll Hub"), never mixed inside one artifact.
- Domains are `<surface>.<env>.marcelinosandroni.com`; `dev` is the only non-production
  environment, so there is no `staging` host anywhere.
- No `-stg`, `-staging` or `hmg` suffix survives in any new name (see deprecation in
  [`branch-flow-environments.md`](./branch-flow-environments.md) §5).

## 3. Domain plan

### 3.1 Inventory

| Environment | Surface | Domain | Runs on | Status |
|---|---|---|---|---|
| Production | ConsigPort operator UI | `consigport.marcelinosandroni.com` | Vercel (project `consigport`, custom domain) | **Already live** |
| Production | Payroll Hub (simulated Central API) | `payrollhub.marcelinosandroni.com` | Render web service (current `consigport-central-mock-2mdv`), custom domain | **New — this spec** |
| DEV | ConsigPort operator UI | `consigport.dev.marcelinosandroni.com` | EC2 VM (branch `develop`), behind Cloudflare | **New — this spec** |
| DEV | Payroll Hub API + admin panel | `payrollhub.dev.marcelinosandroni.com` | EC2 VM: mock container `:8081` + panel container `:5174` | **New — this spec** |

### 3.2 The EC2 VM as the DEV environment

The DEV environment is **branch `develop`, running on the EC2 VM** — not on Render. Render hosts
production only. The VM holds the whole stack per deploy: frontend, backend, Postgres, the Payroll
Hub mock and the Payroll Hub panel, started by the CD workflow of
[`branch-flow-environments.md`](./branch-flow-environments.md) §4 over SSH into the VM.

| Property | Value |
|---|---|
| Elastic IPv4 | `77.112.178.71` |
| TLS | Cloudflare — Universal SSL at the edge; **cloudflared** named tunnel to the origin (recommended, no open inbound ports, no origin certificate management). Alternative: proxied A records to the elastic IP with an nginx TLS origin using a Cloudflare Origin CA certificate |
| Routing | cloudflared ingress maps hostname → local port: `consigport.dev…` → `:5173`, `payrollhub.dev…` → `:5174` (panel nginx, which proxies `/_panel`, `/_admin`, `/autorizacoes` to `:8081`) |
| Deploy trigger | push to `develop` (workflow `cd-develop`) |
| Data | DEV Postgres on the VM; disposable, no backups — DEV state is a fixture, reset is one command |

### 3.3 DNS records needed

Cloudflare zone `marcelinosandroni.com`. Proxied (orange cloud) everywhere unless noted.

| Record | Type | Target | Note |
|---|---|---|---|
| `consigport` | existing | unchanged (live) | Do not touch; verify only |
| `payrollhub` | CNAME | `consigport-central-mock-2mdv.onrender.com` | Render custom domain configured in the service dashboard; Cloudflare SSL mode **Full** (Render terminates its own TLS) |
| `consigport.dev` | A | `77.112.178.71` | Only when using the nginx-origin option; with the recommended cloudflared tunnel the record is the tunnel's CNAME (<tunnel-id>.cfargotunnel.com) — pick one per record, never both |
| `payrollhub.dev` | A / CNAME | `77.112.178.71` (or the tunnel CNAME) | Same rule as above |
| `*.dev` | A / CNAME | same target as the `dev` records | **Recommended:** future DEV surfaces (a new admin, a storybook) need no new DNS — cloudflared routes by hostname |

TLS summary:

- **Production:** Cloudflare Universal SSL (edge) → Render/Vercel TLS. Flexible is forbidden;
  **Full** minimum — the origin always encrypts.
- **DEV:** cloudflared tunnel (encrypted end-to-end, no open ports) or nginx + Origin CA with
  **Full (strict)**. Plain HTTP on the public IP is never exposed; `cloudflared` needs no inbound
  firewall rule at all, which is why it is the recommendation.

### 3.4 Environment variables per environment

One naming law: **`VITE_*` only in the panel/operator frontends (build-time, public); server-side
variables are unprefixed and never public; secrets exist only in the server's environment.**

| App | Variable | Production | DEV (EC2) | Purpose |
|---|---|---|---|---|
| `frontend/` (operator UI) | `VITE_API_BASE_URL` | backend Render URL (unchanged) | `http://consigport.dev.marcelinosandroni.com/api` (same-origin path via nginx) or `http://backend:8080` inside the VM network | API base baked into the bundle |
| `backend/` | `CORS_ALLOWED_ORIGINS` | `https://consigport.marcelinosandroni.com` (exact list, no wildcards) | `https://consigport.dev.marcelinosandroni.com,https://payrollhub.dev.marcelinosandroni.com` | Browser origins allowed to call the API |
| `backend/` | `CENTRAL_BASE_URL` | `https://payrollhub.marcelinosandroni.com` | `http://payroll-hub-mock:8081` (compose network) | Where the backend finds the hub |
| `backend/` | `HMAC_SECRET`, `DATABASE_URL`, `POSTGRES_USER/PASSWORD` | Render-managed secrets | VM env file (`/etc/consigport/dev.env`, mode 600, never in the repo) | Secrets |
| mock (Payroll Hub) | `MOCK_PANEL_ENABLED` | `false` — **panel API absent in production** | `true` | Panel exposure switch (see panel spec §10) |
| mock (Payroll Hub) | `MOCK_ADMIN_ENABLED` | `false` — `POST /_admin/reset` cannot hit production | `true` | Admin/test endpoints switch |
| mock (Payroll Hub) | `MOCK_CONFIRMATION_DELAY_MS` | default `2000` | default `2000`, adjustable from the panel console | Async confirmation delay |
| mock (Payroll Hub) | `MOCK_TIMEOUT_DELAY_MS` | default `6000` | same | Sleep used by the timeout scenarios |
| `central-convenios-mock-web/` | `VITE_PANEL_API_BASE_URL` | not set in production (no production build) | same-origin default (empty → nginx proxies `/_panel/*` to the mock) | Panel API base, build-time |

Rules: values never cross environments by copy-paste; the DEV env file lives only on the VM; the
production blueprint keeps its secrets in Render's secret store. `.env.example` files in the repo
show the variable **names** with placeholder values only.

### 3.5 Deployment topology (ASCII)

```
                          ┌────────────────────────────────────────────┐
                          │              Cloudflare                    │
                          │  zone marcelinosandroni.com · Universal TLS│
                          └───────┬───────────────────────┬────────────┘
                consigport.       │                       │  payrollhub.
                marcelinosandroni │                       │  marcelinosandroni
                .com              │                       │  .com
                                  ▼                       ▼
        ┌───────────────────────────────────┐   ┌──────────────────────────────────┐
        │        PRODUCTION                 │   │        PRODUCTION                │
        │                                   │   │                                  │
        │  Vercel  consigport (front)       │   │  Render  consigport-central-     │
        │    │ VITE_API_BASE_URL            │   │          mock-2mdv (Payroll Hub) │
        │    ▼                              │   │    · business contract (pt-BR)   │
        │  Render consigport-api-2mdv       │──▶│    · MOCK_PANEL_ENABLED=false    │
        │    │ HMAC + Idempotency-Key       │   │    · MOCK_ADMIN_ENABLED=false    │
        │    ▼                              │   │    · NO panel service, NO domain │
        │  Render Postgres (consigport-db)  │   │      for the console             │
        └───────────────────────────────────┘   └──────────────────────────────────┘
                    ▲ deploys: cd-production (manual dispatch + approval only)

   ═══════════════════════════════════════════════════════════════════════════════
        DEV — everything below lives on the EC2 VM (77.112.178.71), branch develop

        consigport.dev.              payrollhub.dev.
        marcelinosandroni.com        marcelinosandroni.com
                 │                            │
        ┌────────▼─────────┐      ┌───────────▼─────────────┐
        │ nginx :5173      │      │ nginx :5174 (panel      │
        │  frontend/ build │      │  container)             │
        │  VITE_API_BASE   │      │  · static SPA           │
        │  _URL → /api     │      │  · /_panel/* , /_admin/*│
        └────────┬─────────┘      │    , /autorizacoes ──▶  │
                 │ /api/*         │    payroll-hub-mock     │
                 ▼                │    container :8081      │
        ┌────────────────────┐    │  · business contract    │
        │ backend/ :8080     │───▶│  · MOCK_PANEL_ENABLED  │
        │  CORS_ALLOWED_     │    │    =true, MOCK_ADMIN_  │
        │  ORIGINS = dev     │    │    ENABLED=true         │
        │  CENTRAL_BASE_URL  │    │  · chaos console API   │
        │  → mock            │    └────────────────────────┘
        └────────┬───────────┘
                 ▼
        ┌────────────────────┐
        │ Postgres :5432     │
        │ (DEV, disposable)  │
        └────────────────────┘

   deploys: cd-develop (push to develop → SSH → compose up → health probes)
```

### 3.6 Rollout order

1. DNS: create `*.dev` records and `payrollhub.dev` (and, if not present, `consigport.dev`).
2. Render: add custom domain `payrollhub.marcelinosandroni.com` to the existing mock service
   (TLS is provisioned by Render automatically after DNS points at it).
3. Backend production: set `CENTRAL_BASE_URL=https://payrollhub.marcelinosandroni.com` — the
   backend then reaches the hub by product name, not by machine hostname. Redeploy (auto on next
   `main` deploy, or manual).
4. VM: cloudflared named tunnel + ingress rules; `compose.dev.yaml` with the four services and
   the env file; first `cd-develop` run proves the whole path.
5. Panel: build `payroll-hub-panel`, verify AC-05.2 (absence in production) against the production
   hostname.

## 4. Open questions

| Question | Position |
|---|---|
| Should the production backend move from `onrender.com` to `api.marcelinosandroni.com`? | Not in this spec. The frontend is already on the customer-facing domain; the API hostname is a follow-up with its own CORS/contract touchpoints. |
| Named tunnel vs proxied A records for DEV? | Recommendation: named tunnel (no inbound ports). The proxied-A path is documented as the fallback so the VM can be reached while the tunnel is adopted. |
| Does the production hub need its own health endpoint name? | The operator UI already treats a cold hub as a feature (wake handling); no new endpoint needed — the `503`/`Retry-After` contract covers it. |
| IPv6 for DEV? | Optional Cloudflare proxy covers it at the edge; the VM is IPv4-only, which is acceptable for DEV. |

## 5. Regras de negócio (BR-ND-xx) e critérios de aceitação

- **BR-ND-01** — Nomes de produto em código: duas palavras minúsculas (`payroll-hub`); em prosa, title case ("Payroll Hub"); nunca misturado dentro de um mesmo artefato.
- **BR-ND-02** — Domínios no formato `<superfície>.<env>.marcelinosandroni.com`; `dev` é o único ambiente não-produção; sufixos `-stg`, `-staging` ou `-hmg` não sobrevivem em nomes novos.
- **BR-ND-03** — `VITE_*` apenas nos frontends (build-time, público); variáveis de servidor sem prefixo, nunca públicas; segredos existem somente no ambiente do servidor (arquivo do VM ou secret store do Render).
- **BR-ND-04** — O painel não existe em produção (`MOCK_PANEL_ENABLED=false`); `payrollhub.marcelinosandroni.com` serve ao `CENTRAL_BASE_URL` do backend, não a publicar o console.

**Critérios de aceitação (naming/domains):**

- **AC-ND-01** — Nenhum nome novo de serviço, container, imagem ou domínio contém `stg`, `staging` ou `hmg`.
- **AC-ND-02** — `consigport.dev.marcelinosandroni.com` e `payrollhub.dev.marcelinosandroni.com` resolvem na EC2 VM (77.112.178.71 / túnel cloudflared) e expõem :5173 e :5174, respectivamente.
- **AC-ND-03** — `payrollhub.marcelinosandroni.com` aponta para o serviço Render do mock (domínio customizado) e o backend de produção o usa como `CENTRAL_BASE_URL`.
- **AC-ND-04** — Nenhuma variável de segredo aparece em `.env.example` nem no bundle do frontend.

## 6. Fluxo de dados (implantação)

```text
push develop ──► cd-deploy (SSH na VM 77.112.178.71)
              ──► compose.dev.yaml (frontend :5173, backend :8080, mock :8081, panel :5174)
              ──► cloudflared (túnel nomeado) ──► consigport.dev… → :5173 ; payrollhub.dev… → :5174
Produção: tag/main ──► aprovação do owner ──► cd-production (dispatch) ──► Vercel (front) + Render (API + mock)
```

## 7. Rastreabilidade

- Origem: decisões de nomeação e domínio do produto Payroll Hub; dependências: `payroll-hub-panel.md` (painel), `branch-flow-environments.md` (branches e ambientes), `docs/process/DEPLOY.md` (implantação atual).
- Contrato de implementação consolidado em `docs/contratos/implementacao.md` (§3.6).