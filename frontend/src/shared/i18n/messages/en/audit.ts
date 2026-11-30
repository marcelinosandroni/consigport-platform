export const audit = {
  "eyebrow": "Audit",
  "title": "Event trail",
  "description": "Every transition of the operation, in the order it happened.",
  "empty": "The operation has no events yet.",
  "event": "Event",
  "previousStatus": "Previous status",
  "newStatus": "New status",
  "details": "Details",
  "createdAt": "When",
  "stateEmpty": "Trail",
  "stateUnknown": "Operation",
  "stateError": "Query",
  "missingOperation": "Tell us which operation to audit.",
  "create": "Request portability",
  "noPreviousStatus": "Start",
  "rawPayload": "Central answer",
  "eventTypes": {
    "OPERATION_CREATED": "Operation created",
    "OPERATION_SUBMITTED": "Operation submitted",
    "POLL_ATTEMPT": "Status query",
    "OPERATION_CONFIRMED": "Operation confirmed",
    "OPERATION_REJECTED": "Operation rejected",
    "ACCOUNT_UPDATED": "Account updated",
    "OPERATION_COMPLETED": "Operation completed",
    "INTEGRATION_FAILED": "Integration failure"
  }
} as const
