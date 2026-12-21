# Feature Spec — Beneficiary Search (replaces login)

## 1. Context

The technical statement puts user login out of scope (`SDD/APP.md` §7). The operator, however, needs to find a beneficiary before starting the portability flow. This feature replaces login with a **beneficiary search**: the beneficiary is found by typing a beneficiary code (ex: `BEN-001`), CPF or name into a search field with modern autocomplete.

The beneficiary selected here is the **session context**: every later screen (agenda, portability request, status, my operations) reads the beneficiary from this selection, exactly as the agenda and audit screens already read query params (see session d002c60 of the AI log).

## 2. Goals

- FR-xx requirements are covered by acceptance criteria, so the implementation task can be opened with a clear contract.
- The API contract added to the frontend is a **single search endpoint** that lists beneficiaries by the three keys.
- UI copy is pt-BR; identifiers stay English (repo rule).

## 3. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | The landing page shows a search field labeled "Buscar beneficiário" with placeholder "Código, CPF ou nome". |
| FR-02 | Typing triggers a debounced query (300 ms) to the search endpoint; queries with fewer than 2 characters show no results. |
| FR-03 | A typeahead lists matching beneficiaries, each row showing name, beneficiary code, masked CPF and the current agreement (ex: `AGR-001`). |
| FR-04 | The typeahead is keyboard navigable: `ArrowDown`/`ArrowUp` move the active row, `Enter` selects, `Esc` closes, `Tab` moves focus out. Focus never traps. |
| FR-05 | Selecting a beneficiary navigates to the authorization step (`/autorizar?beneficiary=<code>`) and persists the selection as the session beneficiary. |
| FR-06 | Each result row has an accessible name combining name + code (screen readers announce the full row). |
| FR-07 | A "Pesquisa avançada" button opens a modal with three fields — code, CPF, name — plus a checkbox "apenas com autorização ativa". |
| FR-08 | The advanced search submits the same endpoint with the three keys as query params and the `activeAuthorizationOnly` flag; results render in the same list component. |
| FR-09 | The endpoint returns a maximum of 20 results per query; the UI shows "Mostrando até 20 resultados — refine a busca" when the page is full. |
| FR-10 | Empty result shows a dedicated state with the message "Nenhum beneficiário encontrado". |
| FR-11 | Search errors (network, 500) show the standard error state with retry; a 502/503 during platform wake-up is treated as the platform waking (see session #78), not as a named failure. |
| FR-12 | Selecting a beneficiary is idempotent: re-selecting the same beneficiary reuses the session value and does not duplicate navigation history beyond one entry. |

## 4. Acceptance criteria

- AC-01 — Typing "001" lists `BEN-001` (fixture of the Central mock) as the first result within 300 ms of the last keystroke.
- AC-02 — CPF is displayed masked (ex: `***.456.789-**`); the raw CPF never appears in the typeahead.
- AC-03 — Full keyboard flow without mouse: 3 keystrokes → `ArrowDown` → `Enter` lands on `/autorizar?beneficiary=BEN-001`.
- AC-04 — Advanced search with "apenas com autorização ativa" checked returns only beneficiaries that have an authorization; unchecked returns all matching.
- AC-05 — Results are limited to 20 and the limiter notice is displayed.
- AC-06 — The session beneficiary set in search survives navigation to agenda and status screens.

## 5. User flow

```text
Landing (CTA "Encontrar beneficiário")
  → Busca de Beneficiário (typeahead)
      ├── seleção do beneficiário ──→ Autorizar Convênio ──→ Agenda ──→ Portabilidade ──→ Status
      └── "Pesquisa avançada" (modal: código, CPF, nome, filtro)
            └── seleção do beneficiário ──→ mesmo caminho acima
```

The full screen journey (landing → search → authorization → agenda → portability → status → audit trail → my operations → chat) is inventoried in [`../design/stitch/app-screen-inventory.md`](../design/stitch/app-screen-inventory.md).

## 6. API contract (frontend needs)

New public route, in English, versioned under `/api/v1`:

| Method | Route | Query params | Response |
|---|---|---|---|
| GET | `/api/v1/beneficiaries` | `query` (code, CPF or name fragment), `code`, `cpf`, `name`, `activeAuthorizationOnly` (bool, default `false`), `page`, `size` (max 20) | Page of `BeneficiarySummary` |

`BeneficiarySummary`:

```json
{
  "beneficiaryId": "BEN-001",
  "name": "Ana Souza",
  "cpfMasked": "***.456.789-**",
  "agreementId": "AGR-001",
  "activeAuthorization": true,
  "openInstallments": 3
}
```

Error codes are the stable English catalog already in the contract (`BENEFICIARY_NOT_FOUND`, `VALIDATION_ERROR`, stable error body). `cpf` and `code` queries are exact-match on the backend; `query`/`name` are prefix/contains. The Central mock keeps the fixture set; no Central call is added by this endpoint (the backend answers from its own store).

## 7. UI texts (pt-BR)

| Key | Text |
|---|---|
| `search.landing.cta` | Encontrar beneficiário |
| `search.field.label` | Buscar beneficiário |
| `search.field.placeholder` | Código, CPF ou nome |
| `search.results.title` | Resultados |
| `search.advanced.button` | Pesquisa avançada |
| `search.advanced.title` | Pesquisa avançada |
| `search.advanced.code` | Código do beneficiário |
| `search.advanced.cpf` | CPF |
| `search.advanced.name` | Nome |
| `search.advanced.activeOnly` | Apenas com autorização ativa |
| `search.advanced.submit` | Pesquisar |
| `search.empty` | Nenhum beneficiário encontrado |
| `search.limitNotice` | Mostrando até 20 resultados — refine a busca |
| `search.error.retry` | Tentar novamente |

## 8. Out of scope

- Authentication, login, password or session tokens — login is out of scope per `SDD/APP.md` §7.
- Creating or editing beneficiaries (the Central owns the roster; the mock seeds it).
- Full CPF display and any LGPD-sensitive field beyond the masked form.
- Beneficiary-facing (not operator-facing) self-service.

## 9. Histórias de usuário

| ID | História | Valor |
|---|---|---|
| US-BS-01 | Como operador, quero digitar código, CPF ou nome no campo "Buscar beneficiário" e ver sugestões atualizadas à medida que digito, para encontrar o beneficiário rapidamente sem usar o mouse. | Agilidade no atendimento |
| US-BS-02 | Como operador, quero percorrer a lista de sugestões com as setas do teclado e confirmar com Enter, para operar o balcão 100% pelo teclado. | Acessibilidade e velocidade |
| US-BS-03 | Como operador, quero abrir a "Pesquisa avançada", preencher código/CPF/nome e marcar "apenas com autorização ativa", para localizar beneficiários habilitados para portabilidade. | Precisão na busca |
| US-BS-04 | Como operador, quero que ao selecionar um beneficiário a sessão lembre dele nas telas seguintes (agenda, status, minhas operações), para não ter que buscá-lo novamente. | Contexto de sessão |

## 10. Regras de negócio (BR-BS-xx)

- **BR-BS-01** — Debounce de 300 ms após a última tecla; consultas com menos de 2 caracteres não disparam requisição.
- **BR-BS-02** — Máximo de 20 resultados por consulta; o aviso "Mostrando até 20 resultados — refine a busca" aparece quando a página está cheia.
- **BR-BS-03** — CPF exibido apenas mascarado (ex: `***.456.789-**`); o CPF bruto nunca aparece no typeahead nem na URL.
- **BR-BS-04** — Selecionar um beneficiário define o beneficiário da sessão e navega para `/autorizar?beneficiary=<code>`; a seleção persiste nas telas seguintes.
- **BR-BS-05** — Re-selecionar o mesmo beneficiário é idempotente: reusa o valor da sessão e adiciona no máximo uma entrada ao histórico de navegação.
- **BR-BS-06** — 502/503 durante o wake-up da plataforma são tratados como "plataforma despertando" (estado padrão), não como falha nomeada; retry está disponível.
- **BR-BS-07** — `query`/nome = prefix/contains no backend; `code` e `cpf` = match exato.

## 11. Fluxo de dados

```text
Landing (CTA "Encontrar beneficiário")
  → input "Buscar beneficiário"
       └─ (debounce 300 ms, ≥ 2 caracteres) ─→ GET /api/v1/beneficiaries?query=...&size=20
       ← Page<BeneficiarySummary> (máx. 20, CPF mascarado)
  → typeahead (nome + código + CPF mascarado + convênio)
       └─ ArrowDown/ArrowUp/Enter/Esc/Tab ─ navegação por teclado, sem foco preso
       └─ Enter na linha ─→ salva beneficiário na sessão ─→ navega /autorizar?beneficiary=<code>
  └─ "Pesquisa avançada" (modal)
       → GET /api/v1/beneficiaries?code=&cpf=&name=&activeAuthorizationOnly=
       └─ mesma lista de resultados
Erros de rede/500 → estado padrão com retry; 502/503 → "plataforma despertando"
```

## 12. Definition of Done (implementação)

- AC-01 a AC-06 verificadas; input com label e placeholder pt-BR; máscara de CPF aplicada; navegação por teclado sem ciclo de foco (foco nunca preso); sessão beneficiária sobrevivendo à navegação search → agenda → status; nenhum dado sensível (CPF bruto, tokens) exposto no frontend.

## 13. Rastreabilidade

- Origem: `SDD/APP.md` §7 (login fora de escopo); sessão IA d002c60 (beneficiário como contexto de sessão por query params).
- Contrato de implementação consolidado em `docs/contratos/implementacao.md` (§3.1).
