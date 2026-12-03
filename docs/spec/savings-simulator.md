# Feature Spec — Savings Simulator (before submitting the portability)

## 1. Context

Before submitting a portability operation, the operator needs to show the beneficiary, in plain numbers, what changes when the installments move to the new creditor: how much is paid per month, how much is paid overall, and how the two CETs (Custo Efetivo Total) compare. This spec defines the **savings simulator**: a step inside the portability flow, computed **client-side** from the agenda data the app already holds.

The simulator is a decision aid, not a mutation: it reads the agenda snapshot and the new-creditor proposal and produces numbers. Submission stays exactly as it is (`POST /portability-operations` with `Idempotency-Key`), and the Central is never called for simulation (BR-03/BR-08 semantics preserved).

## 2. Goals

- The beneficiary sees monthly and total savings before committing — the numbers the decision needs.
- The comparison is honest: CET bars side by side, with the disclaimer that the simulation uses the current agenda snapshot.
- Zero backend surface: pure client-side computation over agenda data (no Central call, no new endpoint).

## 3. Inputs

| Input | Source |
|---|---|
| Current installments (agreement, amount, discount date, status) | `GET /api/v1/beneficiaries/{id}/agenda` (already read by the agenda screen) |
| Selected parcels for portability | agenda selection of the portability screen |
| Current creditor rate (monthly, %) | static field per agreement, seeded from the fixture data (not computed) |
| New creditor proposal (rate, term, fees) | form on the portability screen (operator input, editable) |
| Remaining term | count of selected `OPEN` parcels, or the entered term |

## 4. Computation (client-side, in BRL)

Given the selected parcels with amounts `a_i` and the two proposals:

- **Current monthly installment**: the parcel `amount` already on the agenda (post-discount payroll value).
- **New monthly installment**: `principal / term` amortized at the new monthly rate `r` → `P * r * (1+r)^n / ((1+r)^n - 1)` (Price amortization) or operator-selected method (Price/SAC).
- **Monthly savings**: `current - new` (positive = saving).
- **Total current**: `Σ a_i`; **total new**: `new * n` (+ declared fees).
- **Total savings**: `total current - total new`.
- **CET of each option**: monthly rate → annual rate `(1+r)^12 - 1`, plus the declared fees of each proposal; CET comparison bars normalized to the higher CET.
- Rounding: money with 2 decimals, half-up (same rule as the domain `Money` value object).

## 5. Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | The simulator opens as a step in the portability flow ("Simulador"), after parcel selection and before confirmation. |
| FR-02 | Shows a side-by-side table: current creditor vs. new creditor — monthly installment, total of installments, CET. |
| FR-03 | Shows the computed **monthly savings** and **total savings** as highlighted numbers, with the sign convention (positive = saving). |
| FR-04 | Shows **CET comparison bars** for the two options, normalized, each labeled with its CET value. |
| FR-05 | The new-creditor proposal (rate, term, fees, amortization) is editable; every change recomputes synchronously. |
| FR-06 | Displays the disclaimer that the simulation is an estimate over the agenda snapshot and not a contractual commitment. |
| FR-07 | When monthly savings ≤ 0, the CTA changes emphasis: the flow may continue, but the panel states that there is no saving at the current proposal. |
| FR-08 | CTA `Continuar para portabilidade` submits with the current proposal values attached to the submission payload. |
| FR-09 | All computation runs client-side; no request is issued during simulation, and no Central call is made. |
| FR-10 | Numbers are i18n-formatted per locale (pt-BR default) using the existing formatter; currency is BRL. |

## 6. Acceptance criteria

- AC-01 — With the seeded beneficiary (`BEN-001`, 3 parcels of R$ 150,00 = R$ 450,00 total) and a new proposal of 1.2%/month over 3 months with no fees, the panel shows monthly savings and total savings computed from the formula, matching a hand-computed reference.
- AC-02 — Editing the rate recomputes installment, total and CET within one interaction (no network request observed).
- AC-03 — A proposal with savings ≤ 0 keeps the CTA enabled but displays the no-saving notice.
- AC-04 — CET bars show both CET values and the higher bar occupies the full normalized width.
- AC-05 — Running the simulator with the Central mock down still produces the numbers (proof of client-side computation).

## 7. User flow

```text
Agenda (seleção de parcelas)
  → Solicitar Portabilidade (dados do novo credor)
      → Simulador de Economia (cálculo cliente-side: parcelas, total, CET)
          → CTA "Continuar para portabilidade"
              → Status da Operação (fluxo assíncrono inalterado)
```

Screen inventory with the full journey: [`../design/stitch/app-screen-inventory.md`](../design/stitch/app-screen-inventory.md) (Solicitar Portabilidade + Simulador row).

## 8. UI texts (pt-BR)

| Key | Text |
|---|---|
| `simulator.title` | Simulador de economia |
| `simulator.currentCreditor` | Credor atual |
| `simulator.newCreditor` | Novo credor |
| `simulator.monthlyInstallment` | Parcela mensal |
| `simulator.totalOfInstallments` | Total das parcelas |
| `simulator.cet` | CET (custo efetivo total) |
| `simulator.monthlySavings` | Economia mensal |
| `simulator.totalSavings` | Economia total |
| `simulator.noSaving` | Na proposta atual não há economia. Ajuste a taxa, o prazo ou as taxas. |
| `simulator.cetBars.title` | Comparação de CET |
| `simulator.disclaimer` | Simulação estimada sobre a agenda atual; não constitui compromisso contratual. |
| `simulator.rate` | Taxa mensal (%) |
| `simulator.term` | Prazo (meses) |
| `simulator.fees` | Tarifas |
| `simulator.amortization` | Amortização |
| `simulator.amortization.price` | Price |
| `simulator.amortization.sac` | SAC |
| `simulator.cta` | Continuar para portabilidade |

## 9. Out of scope

- Server-side calculation, CET certification, or any regulatory disclosure document.
- Consignable margin calculation (explicitly out of scope per `SDD/APP.md` §7) — the simulator uses only the parcels on the agenda.
- Any endpoint, persistence or Central call for simulation.