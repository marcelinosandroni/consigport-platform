/**
 * The savings simulator: pure, client-side computation over the agenda data.
 *
 * Zero backend surface: nothing here issues a request. The numbers are what
 * the operator shows the beneficiary before committing to the portability.
 *
 * Rounding follows the domain Money rule: money with 2 decimals, half-up
 * (away from zero).
 */

/** The amortization methods the operator can choose for the new proposal. */
export type Amortization = 'price' | 'sac'

/** The new-creditor proposal, as the operator edits it on the screen. */
export type SimulatorProposal = {
  /** Monthly rate, in percent (e.g. 1.2 means 1.2% a.m.). */
  readonly rate: number
  /** Remaining term, in months. */
  readonly term: number
  /** Declared fees, in BRL. */
  readonly fees: number
  readonly amortization: Amortization
}

/** The result of the simulation, in BRL. */
export type SimulatorResult = {
  readonly currentInstallment: number
  readonly currentTotal: number
  /** Annual CET of the current creditor, in percent. */
  readonly currentCET: number
  readonly newInstallment: number
  readonly newTotal: number
  /** Annual CET of the new creditor, in percent. */
  readonly newCET: number
  readonly monthlySavings: number
  readonly totalSavings: number
}

/**
 * The current creditor's monthly rate, seeded from the fixture data per
 * agreement. Not computed: a static field of the current agreement.
 * 2.5% a.m. → ~34.49% a.a.
 */
const CURRENT_CREDITOR_MONTHLY_RATE = 2.5

/** Half-up rounding to 2 decimals (away from zero, like the domain Money). */
const round2 = (value: number): number => {
  const sign = Math.sign(value)
  return (sign * Math.round(Math.abs(value) * 100)) / 100
}

/** Annual rate from a monthly rate: (1 + r)^12 - 1, in percent. */
const annualRate = (monthlyRatePercent: number): number =>
  round2((Math.pow(1 + monthlyRatePercent / 100, 12) - 1) * 100)

/** Price amortization installment: P * r * (1 + r)^n / ((1 + r)^n - 1). */
const priceInstallment = (
  principal: number,
  monthlyRatePercent: number,
  term: number
): number => {
  const r = monthlyRatePercent / 100
  if (r === 0) return round2(principal / term)
  const pow = Math.pow(1 + r, term)
  return round2(principal * (r * pow) / (pow - 1))
}

/** SAC schedule: fixed principal amortization plus interest on the balance. */
const sacSchedule = (
  principal: number,
  monthlyRatePercent: number,
  term: number
): { readonly firstInstallment: number; readonly total: number } => {
  const r = monthlyRatePercent / 100
  const fixedPrincipal = principal / term
  let balance = principal
  let total = 0
  let firstInstallment = 0
  for (let i = 0; i < term; i++) {
    const interest = balance * r
    const installment = round2(fixedPrincipal + interest)
    if (i === 0) firstInstallment = installment
    total += installment
    balance -= fixedPrincipal
  }
  return { firstInstallment, total: round2(total) }
}

/**
 * Computes the simulation from the selected installment amounts and the
 * new-creditor proposal. Pure: same input always yields the same numbers.
 */
export const computeSimulation = (
  amounts: readonly number[],
  proposal: SimulatorProposal
): SimulatorResult => {
  const principal = amounts.reduce((total, amount) => total + amount, 0)
  const count = Math.max(amounts.length, 1)

  // The current monthly installment is the parcel value already on the
  // agenda: the average of the selected installments (each parcel is one
  // monthly debit of the payroll).
  const currentInstallment = round2(principal / count)
  const currentTotal = round2(principal)

  const newInstallment =
    proposal.amortization === 'sac'
      ? sacSchedule(principal, proposal.rate, proposal.term).firstInstallment
      : priceInstallment(principal, proposal.rate, proposal.term)

  const newTotal =
    proposal.amortization === 'sac'
      ? round2(
          sacSchedule(principal, proposal.rate, proposal.term).total +
            proposal.fees
        )
      : round2(newInstallment * proposal.term + proposal.fees)

  const currentCET = annualRate(CURRENT_CREDITOR_MONTHLY_RATE)
  const newCET = annualRate(proposal.rate)

  return {
    currentInstallment,
    currentTotal,
    currentCET,
    newInstallment,
    newTotal,
    newCET,
    monthlySavings: round2(currentInstallment - newInstallment),
    totalSavings: round2(currentTotal - newTotal),
  }
}

/**
 * Normalizes two CET values to the higher one, so the comparison bar of the
 * higher CET occupies the full width and the other is proportional.
 * Returns the fill share of each option, from 0 to 1.
 */
export const normalizeCetBars = (
  currentCET: number,
  newCET: number
): { readonly currentShare: number; readonly newShare: number } => {
  const higher = Math.max(currentCET, newCET)
  if (higher <= 0) return { currentShare: 0, newShare: 0 }
  return {
    currentShare: currentCET / higher,
    newShare: newCET / higher,
  }
}
