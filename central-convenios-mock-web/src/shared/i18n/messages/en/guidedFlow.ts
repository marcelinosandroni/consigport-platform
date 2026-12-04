/**
 * The steps of the portability flow.
 *
 * One module per namespace (rule 5.6): the keys of the stepper live in this
 * file and in nobody else's. The sentence of each step is a rule, not a
 * promise: it states what the step requires, in one line.
 */
export const guidedFlow = {
  "label": "Steps of the transaction",
  "flow": "deterministic flow",
  "counter": "Step",
  "current": "Current",
  "pending": "Waiting",
  "done": "Done",
  "stepAuthorize": "Authorize",
  "stepAuthorizeRule": "The consent of the beneficiary",
  "stepAuthorizeNote": "Digital opt-in",
  "stepInstallments": "Choose installments",
  "stepInstallmentsRule": "Only the eligible ones",
  "stepInstallmentsNote": "Selection per installment",
  "stepAccount": "Receiving account",
  "stepAccountRule": "Validated once",
  "stepAccountNote": "Bank, branch and account",
  "stepTrack": "Follow",
  "stepTrackRule": "Until the Central confirms",
  "stepTrackNote": "Status by polling"
} as const