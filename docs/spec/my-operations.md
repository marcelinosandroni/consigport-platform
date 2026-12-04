# Feature Spec — My Operations (Minhas operações)

## 1. Context

After a beneficiary is selected (see [`beneficiary-search.md`](./beneficiary-search.md)), the operator needs a consolidated view of that beneficiary's portability operations — the "painel" with history required by the technical statement (audit trail per operation). This spec defines the **Minhas operações** screen: a filterable, searchable list of the beneficiary's operations with per-row actions.

## 2. Goals

- Every operation of the session beneficiary is listed with the fields the decision needs: protocol, beneficiary, installments, total, status and freshness.
- The two row actions (`Ver trilha`, `Baixar comprovante`) reuse existing endpoints — no new backend mutation is introduced.

## 3. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | The screen lists portability operations of the beneficiary selected in the session (from beneficiary search). |
| FR-02 | A status filter offers `Todos`, `Em andamento`, `Concluídas` and `Rejeitadas`; default is `Todos`. |
| FR-03 | A period filter offers `Últimos 7 dias`, `Últimos 30 dias` and `Todo o período`, applied on `updatedAt`; default is `Últimos 30 dias`. |
| FR-04 | A search field filters by protocol (`PRT-…`) within the loaded list; matching is prefix-based. |
| FR-05 | Each row shows: protocol, beneficiary name/code, number of installments, total amount, status badge and updated-at formatted pt-BR. |
| FR-06 | Status badges follow the canonical palette: `EM ANDAMENTO` (PENDING/CREATED/INTEGRATION_ERROR), `CONCLUÍDA` (COMPLETED) and `REJEITADA` (REJECTED), with the rejection reason available on hover/title. |
| FR-07 | The action `Ver trilha` navigates to the operation's audit trail screen. |
| FR-08 | The action `Baixar comprovante` downloads a PDF receipt for the operation; the button is disabled with an explanatory tooltip while the operation has not reached a terminal status. |
| FR-09 | The list shows an empty state with an illustration, the message "Nenhuma operação encontrada" and a CTA back to beneficiary search when the filters exclude everything. |
| FR-10 | Operations refresh on screen focus; a polling interval of 30 s is acceptable and never faster than the status polling already used by the status screen. |
| FR-11 | Filters and the protocol search are reflected in the URL query string, so the screen is shareable and survives reload. |
| FR-12 | Without a session beneficiary the screen shows a prompt to select one first (beneficiary search), not a blank list. |

## 4. Acceptance criteria

- AC-01 — With the seeded beneficiary (`BEN-001`) and one operation, the row shows protocol `PRT-yyyyMMdd-NNNN`, 3 parcelas, the total in BRL and the status badge.
- AC-02 — Filter `Rejeitadas` shows only operations with status `REJECTED`; the reason appears on hover.
- AC-03 — Typing a protocol prefix narrows the list to the matching rows without a new request when the result set is already loaded.
- AC-04 — `Ver trilha` lands on the audit trail for that exact operation id.
- AC-05 — `Baixar comprovante` on a `COMPLETED` operation downloads a PDF whose header repeats protocol, beneficiary and total.
- AC-06 — Empty filter combination renders the empty state with CTA.

## 5. User flow

```text
Minhas Operações (beneficiário da sessão)
  ├── filtros (status, período) + busca por protocolo
  ├── "Ver trilha" ────────→ Trilha de Eventos
  └── "Baixar comprovante" ─→ (PDF gerado no cliente a partir dos dados da operação)
```

The screen set and the flow between them are inventoried in [`../design/stitch/app-screen-inventory.md`](../design/stitch/app-screen-inventory.md).

## 6. API contract (frontend needs)

Depends on **beneficiary-search** (session beneficiary) and the existing operations API — read-only, no new endpoints:

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/v1/portability-operations?beneficiaryId=<id>&status=&page=&size=` | List the beneficiary's operations (existing route, per session d002c60 selectors accept the beneficiary from query params) |
| GET | `/api/v1/portability-operations/{id}` | Detail: total, installments, protocol, status, updatedAt |
| GET | `/api/v1/portability-operations/{id}/events` | Source of `Ver trilha` |
| GET | `/api/v1/beneficiaries/{id}/agenda` | Context for the receipt (installments snapshot) |

The receipt PDF is composed client-side from the operation detail plus the agenda snapshot — the same data the status screen already polls. No new backend mutation and no Central call is added by this feature.

## 7. UI texts (pt-BR)

| Key | Text |
|---|---|
| `operations.title` | Minhas operações |
| `operations.filter.status` | Status |
| `operations.filter.status.all` | Todos |
| `operations.filter.status.inProgress` | Em andamento |
| `operations.filter.status.completed` | Concluídas |
| `operations.filter.status.rejected` | Rejeitadas |
| `operations.filter.period` | Período |
| `operations.filter.period.7d` | Últimos 7 dias |
| `operations.filter.period.30d` | Últimos 30 dias |
| `operations.filter.period.all` | Todo o período |
| `operations.search.placeholder` | Buscar por protocolo |
| `operations.table.protocol` | Protocolo |
| `operations.table.beneficiary` | Beneficiário |
| `operations.table.installments` | Parcelas |
| `operations.table.total` | Total |
| `operations.table.status` | Status |
| `operations.table.updatedAt` | Atualizado em |
| `operations.badge.inProgress` | EM ANDAMENTO |
| `operations.badge.completed` | CONCLUÍDA |
| `operations.badge.rejected` | REJEITADA |
| `operations.action.trail` | Ver trilha |
| `operations.action.receipt` | Baixar comprovante |
| `operations.receipt.disabledTooltip` | Comprovante disponível ao concluir a operação |
| `operations.empty.title` | Nenhuma operação encontrada |
| `operations.empty.cta` | Buscar outro beneficiário |
| `operations.noBeneficiary` | Selecione um beneficiário para ver as operações |

## 8. Out of scope

- Editing, cancelling or retrying operations from this screen (mutations stay in the portability flow).
- Generating a legally signed receipt — the PDF is a display artifact of contract data.
- Aggregated reports across multiple beneficiaries.

## 9. Dependencies

- [`beneficiary-search.md`](./beneficiary-search.md) — provides the session beneficiary.
- Operations API by beneficiary — the existing read routes (+ beneficiary selector on the list, already shipped).

## 10. Histórias de usuário

| ID | História | Valor |
|---|---|---|
| US-MO-01 | Como operador, quero listar as operações do beneficiário da sessão com protocolo, parcelas, total, status e data de atualização, para acompanhar o histórico do beneficiário em um só painel. | Visão consolidada |
| US-MO-02 | Como operador, quero filtrar por status e período e buscar por prefixo de protocolo (`PRT-…`), para localizar rapidamente uma operação específica sem recarregar a tela. | Localização rápida |
| US-MO-03 | Como operador, quero abrir a trilha de eventos de uma operação e baixar o comprovante em PDF quando ela estiver concluída, para evidenciar o andamento e entregá-lo ao beneficiário. | Evidência e entrega |

## 11. Regras de negócio (BR-MO-xx)

- **BR-MO-01** — Sem beneficiário da sessão: a tela exibe o prompt "Selecione um beneficiário para ver as operações" e nunca uma lista vazia enganosa.
- **BR-MO-02** — Filtros de status/período e busca por protocolo são espelhados na query string da URL (tela compartilhável e sobrevive a recarga).
- **BR-MO-03** — Busca por protocolo é prefix-match (`PRT-…`) sobre a lista já carregada; não gera nova requisição enquanto o conjunto carregado for suficiente.
- **BR-MO-04** — "Baixar comprovante" fica desabilitado com tooltip enquanto o status não for terminal; o PDF é composto client-side a partir do detail da operação + snapshot da agenda.
- **BR-MO-05** — Refresh no foco da tela; polling opcional de 30 s, nunca mais rápido que o polling da tela de status.
- **BR-MO-06** — Nenhuma mutação nesta tela (edição, cancelamento e retry ficam no fluxo de portabilidade).

## 12. Fluxo de dados

```text
Beneficiário da sessão (beneficiary-search)
  → GET /api/v1/portability-operations?beneficiaryId=<id>&status=&page=&size=
  ← lista de operações (protocolo, beneficiário, parcelas, total, status, updatedAt)
  → filtros (status, período) + busca por protocolo (prefix, client-side)  [espelhado na URL]
  → linha: "Ver trilha" ────────→ GET /api/v1/portability-operations/{id}/events ───→ tela de trilha de eventos
  → linha: "Baixar comprovante" ─→ GET /api/v1/portability-operations/{id}
                                   └─→ GET /api/v1/beneficiaries/{id}/agenda
                                   └─→ PDF composto client-side (protocolo, beneficiário, total no cabeçalho)
```

## 13. Definition of Done (implementação)

- Linha da tabela mostra protocolo `PRT-yyyyMMdd-NNNN`, N parcelas, total em BRL e badge de status; filtro `Rejeitadas` mostra o motivo da rejeição no hover/título; `Ver trilha` leva à trilha da operação exata; PDF de comprovante com cabeçalho repetindo protocolo, beneficiário e total; estado vazio com CTA "Buscar outro beneficiário"; sem beneficiário da sessão → prompt de seleção.

## 14. Rastreabilidade

- Origem: requerimento do desafio técnico "painel com o histórico/trilha de auditoria de cada operação realizada"; session d002c60 (seletor de beneficiário por query params).
- Contrato de implementação consolidado em `docs/contratos/implementacao.md` (§3.2).
