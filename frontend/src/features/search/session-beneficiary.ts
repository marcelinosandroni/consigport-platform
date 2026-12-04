/** The beneficiary chosen in the search, kept as the session context. */
const KEY = 'consigport-beneficiary'

/** Perserves the chosen code so the following screens (agenda, status, my
 * operations) can read the same beneficiary the operator selected here. */
export const setSessionBeneficiary = (code: string): void => {
  try {
    sessionStorage.setItem(KEY, code)
  } catch {
    // Storage unavailable: the selection lives only in this screen.
  }
}

/** The code the operator selected earlier, or null when none was chosen. */
export const getSessionBeneficiary = (): string | null => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}
