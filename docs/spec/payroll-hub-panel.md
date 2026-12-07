# Payroll Hub — Admin Panel of the Simulated Central (Specification)

> **Status:** Proposed · **Owner:** repository owner · **Date:** 2026-12-03
> **Type:** SDD product specification (docs only — no code in this change)
>
> References: [`SDD/DESIGN.md`](../../SDD/DESIGN.md) (visual law) ·
> [`SDD/APP-STACK.md`](../../SDD/APP-STACK.md) (module boundaries) ·
> [`docs/spec/desafio-tecnico.md`](./desafio-tecnico.md) (challenge) ·
> [`docs/spec/naming-domains.md`](./naming-domains.md) (names and domains) ·
> [`docs/spec/branch-flow-environments.md`](./branch-flow-environments.md) (branches and environments) ·
> [`contracts/central-api.yaml`](../../contracts/central-api.yaml) (mock contract) ·
> [`docs/quality/GATES.md`](../quality/GATES.md)

---

## 1. Purpose

The simulated **Central de Convênios** (module [`central-convenios-mock-api/`](../../central-convenios-mock-api)) today is a
headless service: its state can only be inspected through the test-only `/_admin/*` endpoints and
`curl`. Demos, validations and failure drills need a visible, operable surface. This spec defines
the **Payroll Hub Admin Panel** — a separate single-page admin application, with its own deployment,
that operates and observes the simulated Central, now productized as **Payroll Hub**.

## 2. Product and naming decision

| Decision | Value |
|---|---|
| Product name of the simulated Central | **Payroll Hub** |
| Replaces | "Central de Convênios mock" in every product-facing surface (README headings, demo script, deploy names, panel UI) |
| Stays unchanged | Java module path `central-convenios-mock-api/`, package `br.com.consigport.central`, the pt-BR business contract (`POST /autorizacoes`, `GET /beneficiarios/{id}/agenda`, `POST /operacoes-portabilidade`, `GET /operacoes-portabilidade/{protocolo}`) and the backend's ACL translation |
| Rationale | The pt-BR contract simulates an external Brazilian system and must stay faithful to the challenge; "Central de Convênios mock" describes a test double, which undersells what the panel delivers. The **product** gets a real name; the **contract** keeps its role |

The panel is a **new product surface**, not a rename of the backend: the mock backend keeps serving
the business contract, and gains a panel API (section 8) that the new panel front consumes.

## 3. Architecture and deployment decision

**Decision: a separate single-page app, deployed as its own container, talking to the same mock
backend.**

```
┌────────────────────── EC2 VM / local compose (DEV only) ──────────────────────┐
│                                                                                │
│  browser ──► central-convenios-mock-web container (nginx, :5174)                        │
│                 │  static SPA assets (Vite + React, Matrix theme)              │
│                 └── reverse-proxy /_panel/*, /_admin/*, /autorizacoes ──►      │
│                        central-convenios-mock-api (:8081)                          │
│                        (in-memory store, HMAC, chaos policy)                   │
└────────────────────────────────────────────────────────────────────────────────┘
```

- **New module:** `central-convenios-mock-web/` (Vite + React 19 SPA — same stack and toolchain as
  [`frontend/`](../../frontend), no RSC: this surface is fully interactive and never indexed).
- **Own deployment:** its own service/container (`central-convenios-mock-web`), its own image
  (`ghcr.io/marcelinosandroni/consigport-platform/central-convenios-mock-web`), its own compose service
  and its own domain (see [`naming-domains.md`](./naming-domains.md)). It is **not** mounted inside
  the `frontend/` app and **not** shipped in the same bundle as the operator UI.
- **Same backend:** the panel has no database and no business logic of its own; it renders and
  mutates the mock's in-memory store through the panel API.
- **Same origin:** the panel container reverse-proxies `/autorizacoes`, `/_admin/*` and `/_panel/*`
  to the mock, so every panel call is same-origin — no CORS setup is needed for the panel itself.
- **Design:** dark Matrix only, consuming the tokens of [`SDD/DESIGN.md`](../../SDD/DESIGN.md)
  verbatim (no new colors, no new fonts, no magic values). Monospace for every number in tables,
  charts and counters, per §2 of that document.

## 4. Screens

### 4.1 Dashboard / monitoring (landing screen)

Live operational view of the simulated Central:

- **Requests-per-minute chart** — bar/line chart of the last 15 minutes, one bucket per minute
  (`GET /_panel/metrics`).
- **Latency percentiles** — `p50` and `p95` in milliseconds over the current sample window, with
  the sample count displayed (a percentile without its sample size is a lie).
- **Active polls counter** — number of operations currently being polled (PENDENTE operations
  whose last status read happened within the last 30 s).
- **Service health cards** — three cards: *Mock API* (self-assessment of the service behind the
  panel), *Frontend* (the panel's own heartbeat, computed client-side), *Latency* (p95 against the
  threshold declared in section 9). Each card shows `UP` / `DEGRADED` / `DOWN` and one line of
  detail.
- **Last events feed** — append-only, newest first: operation transitions, chaos toggles, resets
  and registry mutations, each with timestamp and actor (`panel` or `test`).

### 4.2 Cadastros (registries)

Four CRUD screens over the mock's in-memory store. Every screen is a filterable table plus a
mutating modal. **All UI copy in pt-BR** (the panel is an internal tool of a Brazilian product);
field names in the API are English (section 8).

| Screen | Registry | Key interactions |
|---|---|---|
| **Beneficiários** | beneficiaries | List (id, name, installment count, authorization count); **"Novo beneficiário" modal** (id + name, validated); edit name; delete (blocked with an explanatory message while authorizations or open installments exist) |
| **Convênios** | agreements | List (id, name, beneficiary count); create/edit/delete; delete blocked while referenced by installments |
| **Parcelas** | installments | List (id, beneficiary, agreement, value, discount date, status); create; edit value/date; switch status `ABERTA` ↔ `FECHADA`; delete |
| **Autorizações (opt-ins)** | authorizations | List (id, beneficiary, agreement, createdAt); create via the signed business endpoint `POST /autorizacoes`; revoke |

Fixtures must survive a reset: `POST /_admin/reset` (existing endpoint, reused by a panel button
with a confirmation step) restores `BEN-001`, `BEN-REJ`, `BEN-MARGIN`, `BEN-TIMEOUT`, the
agreements `AGR-001..005` and the installments `PAR-001..PAR-301` exactly as
[`SeedData.java`](../../central-convenios-mock-api/src/main/java/br/com/consigport/central/store/SeedData.java)
defines them today.

### 4.3 Chaos / simulation console

Toggles that inject the deterministic failures the demo needs, replacing hand-written
`X-Mock-*` headers and `-REJ`/`-TIMEOUT` hacks:

| Toggle | Effect |
|---|---|
| Force `500` on agenda | Every `GET /beneficiarios/{id}/agenda` answers `500` until switched off |
| Force timeout on status | Every status read sleeps the configured timeout delay before answering |
| Reject by margin | Every new operation is rejected with `MARGEM_CONSIGNADA_INSUFICIENTE` regardless of value |
| Confirmation delay (2–10 s) | Replaces the fixed async confirmation delay used by the transition scheduler |
| **Central sleeping** | Business endpoints answer `503` with `Retry-After: 30`; health cards flip to `DOWN`; used to exercise the operator UI's wake handling |

- **Active scenarios panel:** every toggle currently on, with how long it has been on, plus a
  one-click *clear all*.
- **Persistent warning banner** on every screen: *"Affects only the DEV/MOCK environment — no
  production data or service is reachable from here."* It cannot be dismissed.
- Invalid input (e.g. delay outside 2–10 s) is rejected with `400` and a field-level message; the
  panel never silently clamps.

### 4.4 Request log

Live table of requests received by the mock: `timestamp`, `method + path`, `status`, `latency`,
`origin`. Filters: method, status class, free-text on path, origin. **Last 100 entries**, newest
first, capped server-side (bounded ring buffer — not a database). A pause/resume button freezes
the view without stopping the capture.

## 5. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | The dashboard SHALL render a requests-per-minute chart for the last 15 minutes, one bucket per minute, from `GET /_panel/metrics`. |
| FR-02 | The dashboard SHALL render `p50` and `p95` latency in milliseconds together with the sample count they were computed from. |
| FR-03 | The dashboard SHALL render an active-polls counter equal to the number of PENDENTE operations whose last status read is younger than 30 s. |
| FR-04 | The dashboard SHALL render three health cards — Mock API, Frontend, Latency — each showing `UP`, `DEGRADED` or `DOWN` plus one line of detail. |
| FR-05 | The dashboard SHALL render the last-events feed, newest first, with timestamp, event type and actor. |
| FR-06 | The beneficiaries screen SHALL list every beneficiary and SHALL offer creation through a **"Novo beneficiário" modal** with id and name, both required, id unique. |
| FR-07 | The agreements screen SHALL list every agreement (convênio) and support create, edit and guarded delete. |
| FR-08 | The installments screen SHALL list every installment (parcela) and support create, edit, status switch `ABERTA` ↔ `FECHADA` and delete. |
| FR-09 | The authorizations screen SHALL list every authorization, create new ones through the signed `POST /autorizacoes` (the panel signs with the DEV HMAC secret, exactly like the backend does), and support revoke. |
| FR-10 | Deleting a beneficiary or agreement that is still referenced SHALL be refused with an explanatory message naming the blocking records. |
| FR-11 | The chaos console SHALL offer the five toggles of §4.3 and reflect the applied state read back from the mock. |
| FR-12 | The chaos console SHALL enforce the confirmation delay bounds: integer seconds in `[2, 10]`; anything else is `400` with a field error. |
| FR-13 | The chaos console SHALL display an active-scenarios panel (toggle, since when, clear-all). |
| FR-14 | Every screen SHALL display the non-dismissable warning that the console affects only the DEV/MOCK environment. |
| FR-15 | The request-log screen SHALL show the last 100 received requests with timestamp, method + path, status, latency and origin, and SHALL support filter by method, status class, path text and origin. |
| FR-16 | The panel SHALL offer reset-to-fixtures backed by the existing `POST /_admin/reset`, behind an explicit confirmation. |
| FR-17 | All live surfaces (metrics, events, log) SHALL update without a manual reload — server-sent events with automatic polling fallback. |
| FR-18 | Every panel interaction SHALL be operable by keyboard alone, with visible focus, and every datum cell SHALL meet AA contrast. |
| FR-19 | The panel and its API SHALL only exist in the DEV/MOCK deployment; production MUST NOT expose them (§10). |

## 6. Acceptance criteria

Given/When/Then, one block per screen. "Panel" means the deployed container; "mock" means the
Payroll Hub backend behind it.

**Dashboard**

- AC-01.1 Given at least one request was received in the last 15 minutes, when the dashboard
  loads, then the chart shows one bar per minute and the newest bucket matches `GET /_panel/metrics`.
- AC-01.2 Given fewer than 30 latency samples, when the dashboard renders the percentiles, then
  the sample count is shown next to them and the values are marked as low-confidence.
- AC-01.3 Given an operation was submitted and not yet confirmed, when its status is polled, then
  the active-polls counter is `1`; after the terminal state, it returns to `0`.
- AC-01.4 Given the mock answers `GET /_panel/health` with `UP`, when the page renders, then the
  Mock API card is `UP`; given a forced `500` toggle is on, then the card is `DEGRADED`.
- AC-01.5 Given an operation transitioned 5 s ago, when the feed renders, then the event appears
  with its timestamp and actor, above older events.

**Cadastros**

- AC-02.1 Given the beneficiaries table is open, when the operator opens **"Novo beneficiário"**
  and submits an id that already exists, then the modal shows a field error and nothing is written.
- AC-02.2 Given a beneficiary with one open installment, when the operator deletes it, then the
  delete is refused and the message names the blocking installment.
- AC-02.3 Given a new installment is created with value `450.00` and a future date, when the
  operator reads the beneficiary's agenda through the business endpoint, then the installment
  appears with status `ABERTA`.
- AC-02.4 Given an authorization is created from the panel, when the backend calls the agenda for
  the same beneficiary and agreement, then the answer is `200` (the panel exercised the real HMAC
  path, not a side door).
- AC-02.5 Given the operator confirms reset-to-fixtures, when it completes, then the four
  canonical beneficiaries, five agreements and all `PAR-*` installments are back, byte-identical
  to `SeedData`.

**Chaos console**

- AC-03.1 Given *force 500 on agenda* is on, when any client reads an agenda, then the answer is
  `500` with the mock's standard error envelope; switching the off restores `200`.
- AC-03.2 Given *force timeout on status* is on, when a status read happens, then it takes at
  least the configured delay and still answers correctly.
- AC-03.3 Given *reject by margin* is on, when a new operation is submitted with a small value,
  then it is rejected with `MARGEM_CONSIGNADA_INSUFICIENTE`.
- AC-03.4 Given the delay field is `1` or `11`, when the operator saves, then the save is refused
  with `400` and the previous value stays applied.
- AC-03.5 Given *Central sleeping* is on, when a business endpoint is called, then it answers
  `503` with `Retry-After: 30` and the health cards show `DOWN`.
- AC-03.6 Given two toggles are on, when the active-scenarios panel renders, then both are listed
  with their elapsed time, and *clear all* turns both off in one action.

**Request log**

- AC-04.1 Given 150 requests arrived, when the log renders, then exactly the last 100 are shown,
  newest first.
- AC-04.2 Given the operator filters `status class = 5xx`, when the filter applies, then only 5xx
  rows remain and the captured stream keeps running underneath.
- AC-04.3 Given the operator pauses the view, when new requests arrive, then the table does not
  change and resuming shows the missed rows.

**Global**

- AC-05.1 Given the operator uses only Tab/Enter, when completing a full CRUD cycle, then every
  step completes and the focused element always has a visible ring.
- AC-05.2 Given a production deployment, when a client requests any `/_panel/*` path, then the
  answer is `404` (the API is disabled, not hidden) and no panel container is running.

## 7. State the mock must gain

The in-memory store (`InMemoryCentralStore`) currently holds `agenda` (beneficiary → installments),
`autorizacoes` and `operacoes`. The panel needs:

| New in-memory structure | Shape | Fixtures |
|---|---|---|
| `beneficiarios` | id → `{ id, name, createdAt }` | one entry per existing agenda key (`BEN-001`, `BEN-REJ`, `BEN-MARGIN`, `BEN-TIMEOUT`) |
| `convenios` | id → `{ id, name, createdAt }` | `AGR-001..AGR-005` (today they exist only as strings inside installments) |
| metrics ring buffer | last 500 latency samples + per-minute counters (15-min window) | empty at boot |
| events deque | last 100 events `{ timestamp, type, actor, detail }` | empty at boot |
| chaos state | the five toggles of §4.3, default all off / delay `2 s` | defaults |

All of it stays in memory and dies with the process — acceptable and documented: the Payroll Hub
is a simulation, its state is a fixture, and `POST /_admin/reset` is the only durability it needs.

## 8. API surface the panel needs (to add to the mock)

**Naming decision:** the panel API lives under the `/_panel` prefix and is documented as a new tag
(`Panel`) in [`contracts/central-api.yaml`](../../contracts/central-api.yaml) — the mock is the only
server that serves it, so one artifact keeps the existing Spectral/oasdiff gates meaningful.
**Panel field names are English** (the panel is ConsigPort's own surface); the business contract
stays pt-BR. The existing `/_admin/*` test contract is untouched and frozen.

Existing, reused as-is:

| Method | Path | Used for |
|---|---|---|
| `POST` | `/_admin/reset` | Reset-to-fixtures (FR-16) |
| `GET` | `/_admin/state` | Test contract; not consumed by the panel |

New panel endpoints:

| Method | Path | Purpose | Response sketch |
|---|---|---|---|
| `GET` | `/_panel/metrics` | Dashboard chart, percentiles, counters | `{ "windowMinutes": 15, "requestsPerMinute": [ { "minute": "2026-12-03T14:35", "count": 12 } ], "latencyMs": { "p50": 12, "p95": 240, "samples": 500 }, "activePolls": 2, "totals": { "requests": 480, "errors": 3 } }` |
| `GET` | `/_panel/health` | Self health signals for the cards | `{ "status": "UP", "checks": [ { "name": "store", "status": "UP", "detail": "…" }, { "name": "chaos", "status": "DEGRADED", "detail": "agenda forced to 500" } ] }` |
| `GET` | `/_panel/events` | Last-events feed | `[ { "timestamp": "…", "type": "OPERATION_CONFIRMED", "actor": "panel", "detail": "PRT-…" } ]` |
| `GET` | `/_panel/stream` | SSE live channel (`text/event-stream`): `metrics`, `event`, `log` channels; falls back to polling the three endpoints above every 5 s | — |
| `GET` | `/_panel/logs` | Request log, newest first | `[ { "timestamp": "…", "method": "GET", "path": "/beneficiarios/BEN-001/agenda", "status": 200, "latencyMs": 9, "origin": "backend" } ]`; query filters `method`, `statusClass`, `path`, `origin`; hard cap 100 |
| `GET` | `/_panel/registry` | Aggregate for the four CRUD screens | `{ "beneficiaries": [...], "agreements": [...], "installments": [...], "authorizations": [...] }` |
| `POST` | `/_panel/beneficiaries` | Create beneficiary | `201` `{ "id": "BEN-100", "name": "…" }`; duplicate id → `409` |
| `PUT` | `/_panel/beneficiaries/{id}` | Edit name | `200` |
| `DELETE` | `/_panel/beneficiaries/{id}` | Delete, guarded | `204`; referenced → `409` with `details.blockedBy` |
| `POST` | `/_panel/agreements` | Create agreement | `201`; duplicate id → `409` |
| `PUT` | `/_panel/agreements/{id}` | Edit agreement | `200` |
| `DELETE` | `/_panel/agreements/{id}` | Delete, guarded | `204`; referenced → `409` |
| `POST` | `/_panel/installments` | Create installment | `201`; unknown beneficiary/agreement → `422` |
| `PUT` | `/_panel/installments/{id}` | Edit value/date/status (`ABERTA`/`FECHADA`) | `200` |
| `DELETE` | `/_panel/installments/{id}` | Delete installment | `204` |
| `DELETE` | `/_panel/authorizations/{id}` | Revoke authorization | `204`; unknown → `404` |
| `GET` | `/_panel/chaos` | Current toggles | `{ "agendaForceError": false, "statusForceTimeout": false, "rejectByMargin": false, "confirmationDelaySeconds": 2, "sleeping": false }` |
| `PUT` | `/_panel/chaos` | Apply toggles | `200` with applied state; `confirmationDelaySeconds` outside `[2, 10]` → `400` with field error; same error envelope and `code` vocabulary as the business contract (`REQUISICAO_INVALIDA`) |
| `POST` | `/_panel/chaos/reset` | Clear all toggles and counters | `200` with default state |

Authorization model for the new endpoints: **no HMAC**. They are DEV-only, same-origin, and
protected by the disable switch of §10 rather than by signatures. This is a deliberate trade-off
(§11) — the alternative (signing panel calls like the backend) would add key handling to a demo
tool without protecting anything real.

Creation of authorizations is the single exception (FR-09): the panel calls the existing signed
`POST /autorizacoes` so that a panel-created opt-in is indistinguishable from a backend-created one
and the HMAC path is exercised in demos.

## 9. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Visual: tokens, spacing, typography and motion come only from [`SDD/DESIGN.md`](../../SDD/DESIGN.md); dark only; no new color, no new font, no magic value (checked by the existing theme-token gate). |
| NFR-02 | Accessibility: full keyboard operation, visible focus ring, AA contrast, `role="status"`/`role="alert"` for async results, labels wired with `aria-describedby`. |
| NFR-03 | Latency card thresholds: `UP` p95 < 250 ms, `DEGRADED` p95 < 800 ms, `DOWN` above — aligned with the k6 threshold of the release gates. |
| NFR-04 | Live updates: SSE primary, 5 s polling fallback; the panel SHALL NOT open a WebSocket or a persistent worker. |
| NFR-05 | Data volume: metrics buffer 500 samples, events deque 100, log 100 — bounded memory, no unbounded growth. |
| NFR-06 | The panel bundle SHALL contain no secret: the DEV HMAC secret is never embedded in the browser code (see §11 — the signed opt-in path therefore signs server-side by the panel container's tiny BFF proxy, or the toggle is DEV-network-only). |
| NFR-07 | Freshness: after a mock restart, all live surfaces reconnect within 5 s and show an explicit "mock restarted — state reset" banner. |

## 10. Production exposure decision

**Decision: the panel MUST NOT be exposed in production. It is not guarded — it does not exist
there.**

- The production mock (Render) runs with `MOCK_PANEL_ENABLED=false` and `MOCK_ADMIN_ENABLED=false`:
  `/_panel/*` and `/_admin/*` are not registered (the container has no panel routes at all, hence
  `404`, per AC-05.2) and `POST /_admin/reset` cannot wipe a live demo from the internet.
- The `central-convenios-mock-web` container/service is declared **only** in the DEV compose file
  (`compose.dev.yaml`) and the local `compose.yaml`; the production blueprint (`render.yaml`) has
  no such service and no such domain. `payrollhub.marcelinosandroni.com` exists so the simulated
  hub has a stable name for the operator UI's `CENTRAL_BASE_URL` — not to publish a console
  against it.
- Rationale: (a) a chaos console pointed at production data would corrupt the only live demo;
  (b) the panel exposes internals (buffers, origins, raw paths) with no product audience in
  production; (c) the DEV/MOCK environment is where failures are rehearsed. If a guarded
  production read-only view is ever wanted, that is a new spec with auth, audit and its own ADR —
  not a configuration flag on this one.

## 11. Trade-offs, risks, open questions

| Item | Position |
|---|---|
| Trade-off: no HMAC on `/_panel/*` | Acceptable because the switch is *off in production*, not because signatures are cheap. Revisit if the panel ever leaves DEV. |
| Trade-off: in-memory only | Accepted: the hub's state is a fixture; restart = `POST /_admin/reset` semantics. No persistence work in this phase. |
| Trade-off: SSE + polling fallback instead of WebSocket | One connection, one protocol, and the fallback path is the same data. The mock stays dependency-free. |
| Risk: metrics filter cost | The metrics filter wraps every request; it must allocate only outside the hot path (per-minute counters + ring buffer), proven by the existing k6 thresholds staying green in DEV. |
| Risk: chaos toggles leak between demos | Mitigated by the always-visible warning, the active-scenarios panel and the *clear all* + reset buttons. |
| Open: who signs the panel's `POST /autorizacoes`? | Preferred: the mock exposes a thin signed passthrough for the DEV network only (`/_panel/authorizations` signed internally). Fallback: DEV HMAC secret injected as a container env var and used by a server-side proxy in the panel container. Decided in the implementation task, documented in the ADR of that task. |
| Open: agreement (convênio) names for fixtures | `AGR-001..005` currently have no names; the fixture enrichment names them (e.g. "Convênio Folha A"). Values fixed in the implementation task against the screenshot approval of the panel. |

## 12. Traceability

| Requirement | Screen | Mock endpoint(s) |
|---|---|---|
| FR-01, FR-02, FR-03 | Dashboard | `GET /_panel/metrics` |
| FR-04 | Dashboard | `GET /_panel/health` (+ client heartbeat) |
| FR-05 | Dashboard | `GET /_panel/events`, `GET /_panel/stream` |
| FR-06..FR-10 | Cadastros | `GET /_panel/registry` + `POST/PUT/DELETE /_panel/beneficiarios|agreements|installments`, `DELETE /_panel/authorizations/{id}`, business `POST /autorizacoes` |
| FR-11..FR-14 | Chaos console | `GET/PUT /_panel/chaos`, `POST /_panel/chaos/reset` |
| FR-15, FR-17 | Request log | `GET /_panel/logs`, `GET /_panel/stream` |
| FR-16 | Any (header action) | `POST /_admin/reset` |
| FR-18 | All | — (design system) |
| FR-19 | — | `MOCK_PANEL_ENABLED`, `MOCK_ADMIN_ENABLED` disable switch |

**Definition of Done for the implementation tasks (not executed here):** `npm run lint`,
`typecheck`, `test:unit` green in `central-convenios-mock-web/`; `./mvnw -pl central-convenios-mock-api -am
verify` green with contract tests for every new endpoint; Spectral green with the new `Panel` tag;
`oasdiff` without breaking change; this spec's acceptance criteria traced in
[`docs/architecture/ARCHITECTURE_AND_TRACEABILITY.md`](../architecture/ARCHITECTURE_AND_TRACEABILITY.md).

## 13. Histórias de usuário

| ID | História | Valor |
|---|---|---|
| US-PH-01 | Como administrador do hub, quero ver métricas ao vivo (requisições/min, p50/p95, polls ativos, cards de saúde e feed de eventos) para operar o mock em demos e drills de falha. | Observabilidade da simulação |
| US-PH-02 | Como administrador, quero criar/editar/excluir beneficiários, convênios, parcelas e autorizações em telas de cadastro, para montar cenários de teste sob demanda. | Montagem de cenários |
| US-PH-03 | Como administrador, quero ligar/desligar toggles de caos (força 500, timeout, rejeição por margem, atraso de confirmação, Central dormindo) para reproduzir falhas controladas. | Drills de falha |
| US-PH-04 | Como administrador, quero consultar o log de requisições (últimas 100) com filtros e resetar para fixtures, para validar comportamentos e limpar o estado entre demos. | Auditoria e limpeza |

## 14. Regras de negócio (BR-PH-xx)

- **BR-PH-01** — Painel e API `/_panel/*` existem apenas em DEV/MOCK; em produção respondem `404` e nenhum container do panel roda (`MOCK_PANEL_ENABLED=false`).
- **BR-PH-02** — Endpoints `/_panel/*` sem HMAC (mesma origem, apenas DEV); exceção: criação de autorizações usa o endpoint assinado `POST /autorizacoes`.
- **BR-PH-03** — Exclusão de beneficiário ou convênio referenciado é recusada com `409` e mensagem nomeando os registros bloqueadores (`blockedBy`).
- **BR-PH-04** — Atraso de confirmação aceita apenas inteiros em `[2, 10]` s; fora do intervalo → `400` com erro de campo e o valor anterior permanece aplicado.
- **BR-PH-05** — Banner não dispensável "afeta apenas o ambiente DEV/MOCK — nenhum dado ou serviço de produção é alcançável daqui" em todas as telas.
- **BR-PH-06** — Estado do hub somente em memória (métricas: 500 amostras; eventos: 100; log: 100); reinício zera o estado; reset apenas via `POST /_admin/reset` com confirmação explícita.
- **BR-PH-07** — Atualizações ao vivo via SSE com fallback de polling de 5 s; sem WebSocket.

## 15. Fluxo de dados

```text
Browser ──► central-convenios-mock-web (SPA, nginx :5174)
             └─ same-origin (reverse proxy) ─► /_panel/*, /_admin/*, /autorizacoes ─► central-convenios-mock-api (:8081)
                                                              (store em memória, HMAC, política de caos)
Live:  GET /_panel/stream (SSE: métricas, eventos, log) com fallback polling de 5 s
CRUD:  GET /_panel/registry → tabelas; POST/PUT/DELETE /_panel/{beneficiaries|agreements|installments};
       DELETE /_panel/authorizations/{id}; criação de autorização → POST /autorizacoes (assinado)
Caos:  GET/PUT /_panel/chaos (delay em [2,10]); POST /_panel/chaos/reset
Reset: POST /_admin/reset (com confirmação) restaura fixtures de SeedData.java
```

## 16. Definition of Done (implementação)

- `npm run lint`, `typecheck` e `test:unit` verdes em `central-convenios-mock-web/`; `./mvnw -pl central-convenios-mock-api -am verify` com testes de contrato para cada novo endpoint; Spectral verde com a tag `Panel`; `oasdiff` sem breaking change; AC-05.2 (produção responde `404` em `/_panel/*`) verificada contra o hostname de produção.

## 17. Rastreabilidade

- Origem: produto "Payroll Hub" painel operável do simulated Central; dependências: `naming-domains.md` (domínios e env vars), `branch-flow-environments.md` (DEV na VM), `contracts/central-api.yaml` (tag `Panel`).
- Contrato de implementação consolidado em `docs/contratos/implementacao.md` (§3.5).