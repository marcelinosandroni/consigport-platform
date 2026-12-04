export const errors = {
  "VALIDATION_ERROR": "The submitted data did not pass validation.",
  "AUTHORIZATION_NOT_FOUND": "This beneficiary has no consent registered.",
  "AUTHORIZATION_REQUIRED": "Authorize the agreement to continue.",
  "BENEFICIARY_NOT_FOUND": "The Central does not know this beneficiary.",
  "OPERATION_NOT_FOUND": "The operation does not exist.",
  "IDEMPOTENCY_KEY_REQUIRED": "The idempotency key is required.",
  "IDEMPOTENCY_CONFLICT": "This operation was already sent with a different content.",
  "INSTALLMENT_NOT_ELIGIBLE": "One of the installments is not eligible.",
  "CENTRAL_UNAVAILABLE": "The Central is unavailable.",
  "INTERNAL_ERROR": "Something broke on our side. Try again."
} as const
