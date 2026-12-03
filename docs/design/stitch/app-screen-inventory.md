# App Screen Inventory — Stitch project 17292363377025621223

> Inventory of the prototype screens of the app part of the ConsigPort platform
> (Google Stitch project `17292363377025621223`, design system ConsigPort Matrix).
> For each screen: purpose, key elements, main CTA and the link to the next
> screen — the full journey of the beneficiary.
>
> Related: the earlier approved screens (phase 5, Stitch project
> `16830799009701615883`) are inventoried in [`README.md`](./README.md); the
> features defined per screen live in [`../../spec/`](../../spec/).

## Journey overview

```text
Landing
  → Busca de Beneficiário ──→ Autorizar Convênio ──→ Agenda de Descontos
      ──→ Solicitar Portabilidade (+ Simulador) ──→ Status da Operação
      ──→ Trilha de Eventos
  ──→ Minhas Operações ──→ Trilha de Eventos
  ──→ Chat de Atendimento IA (disponível em qualquer tela, painel acoplado)
```

## Screens

### 1. Landing

- **Purpose:** present the platform and route the operator into the flow with a single CTA — no login, the beneficiary is found by search.
- **Key elements:** navigation, status chip (platform waking/awake), hero, single CTA, short step strip, guarantees, footer.
- **Main CTA:** `Encontrar beneficiário`.
- **Links to:** Busca de Beneficiário.

### 2. Busca de Beneficiário

- **Purpose:** find the beneficiary by code (ex: `BEN-001`), CPF or name instead of logging in.
- **Key elements:** search field with placeholder "Código, CPF ou nome", typeahead listing rows with name/code/masked CPF/agreement, keyboard navigation, `Pesquisa avançada` button opening a modal (code, CPF, name, filter "apenas com autorização ativa"), empty and error states.
- **Main CTA:** select a beneficiary in the typeahead (advanced modal: `Pesquisar`).
- **Links to:** Autorizar Convênio, with the selected beneficiary as session context.

### 3. Autorizar Convênio

- **Purpose:** capture the beneficiary's opt-in (consent) to query the discount agenda, linked to beneficiary + agreement.
- **Key elements:** fields `BENEFICIÁRIO` / `CONVÊNIO` pre-filled from the session, validation states, submit + cancel buttons.
- **Main CTA:** `Autorizar e continuar`.
- **Links to:** Agenda de Descontos (after `POST /authorizations`).

### 4. Agenda de Descontos

- **Purpose:** show the beneficiary's future installments and allow selecting the eligible ones.
- **Key elements:** hairline table of installments (value, discount date, origin agreement, status), ELEGÍVEL / NÃO ELEGÍVEL chips, running total of the selection.
- **Main CTA:** `Continuar` with the selected parcels.
- **Links to:** Solicitar Portabilidade + Simulador.

### 5. Solicitar Portabilidade + Simulador

- **Purpose:** submit the portability with the receiving account, previewing the economics; the simulator shows current creditor vs. new creditor.
- **Key elements:** parcel summary, new-creditor proposal (rate, term, fees, amortization), simulator table (monthly installment, total, CET, monthly savings, total savings), CET comparison bars, idempotency note, confirmation view.
- **Main CTA:** simulator `Continuar para portabilidade` → confirmation `Confirmar portabilidade`.
- **Links to:** Status da Operação.

### 6. Status da Operação

- **Purpose:** follow the asynchronous confirmation of the operation.
- **Key elements:** protocol, status badge, the 3-step asynchronous cycle (submitted → Central → confirmed), live polling, rejection/failure states with the reason, skeleton during platform waking.
- **Main CTA:** `Ver trilha` / `Atualizar`.
- **Links to:** Trilha de Eventos; back to Minhas Operações.

### 7. Trilha de Eventos

- **Purpose:** show the immutable audit trail of one operation.
- **Key elements:** chronological timeline (created, submitted, poll attempts, confirmed, account updated, completed), previous → new status per event, details and timestamps, immutability note, rejection reason highlighted.
- **Main CTA:** `Baixar comprovante` / back to the operation.
- **Links to:** back to Status da Operação (or Minhas Operações).

### 8. Minhas Operações

- **Purpose:** list the beneficiary's operations with filters and search.
- **Key elements:** status filter (Todos / Em andamento / Concluídas / Rejeitadas), period filter (7 / 30 days / all), protocol search, rows with protocol/beneficiary/installments/total/status badge/updated-at, actions `Ver trilha` and `Baixar comprovante` (PDF), empty state.
- **Main CTA:** `Ver trilha` (per row) / search + filters.
- **Links to:** Trilha de Eventos; (row action downloads the receipt).

### 9. Chat de Atendimento IA

- **Purpose:** answer questions about operation status and next steps without leaving the screen; escalate to a human when out of data.
- **Key elements:** docked panel (bottom-right), greeting naming the session beneficiary, answer citing protocol and update time, quick replies (`Falar com atendente`, `Baixar comprovante`, `Nova portabilidade`), human-handoff state, guardrails (no financial advice, no fabricated data, no mutation).
- **Main CTA:** quick reply chips / send message.
- **Links to:** Status da Operação (via "Nova portabilidade" / context), the operations screen receipt download, human channel.

## Dependencies

| Screen | Depends on |
|---|---|
| Busca de Beneficiário | beneficiary-search spec + `GET /api/v1/beneficiaries` (new) |
| Minhas Operações | my-operations spec + existing operations read routes |
| Chat de Atendimento IA | ai-support-chat spec + session beneficiary context |
| Solicitar Portabilidade + Simulador | savings-simulator spec (client-side) + agenda data |