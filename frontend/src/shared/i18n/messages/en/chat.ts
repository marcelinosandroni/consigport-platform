export const chat = {
  "title": "Support",
  "open": "Open support",
  "close": "Close",
  "greeting": "Hi! I'm here to help with {{beneficiary}}'s operations.",
  "inProgress_one": "{{count}} operation in progress",
  "inProgress_other": "{{count}} operations in progress",
  "noBeneficiary": "Hi! I can help with your beneficiary's operations. Select the beneficiary in the search to get started.",
  "noOperations": "I found no operations in progress for {{beneficiary}}.",
  "input": {
    "placeholder": "Write your question…"
  },
  "sending": "Sending…",
  "quick": {
    "human": "Talk to an agent",
    "receipt": "Download receipt",
    "newPortability": "New portability",
    "trail": "View this operation's trail",
    "meaningPending": "What does PENDING mean?"
  },
  "tooltip": {
    "receiptDisabled": "The receipt is available when the operation reaches a terminal state."
  },
  "handoff": {
    "title": "Human support",
    "body": "An agent has taken over this conversation. The AI assistant is on pause."
  },
  "refusal": {
    "financial": "I cannot give financial advice. I can show you the operation's data or put you in touch with an agent.",
    "noData": "I don't have that information in the operation's data.",
    "humanFallback": "Would you like to talk to an agent?"
  },
  "source": "According to operation {{protocol}}, last updated at {{when}}.",
  "statusLabel": {
    "created": "created",
    "pending": "in progress",
    "confirmed": "confirmed",
    "completed": "completed",
    "rejected": "rejected",
    "integrationerror": "with integration error"
  },
  "statusMeaning": {
    "created": "Created: the operation was created and is on its way to the Central.",
    "pending": "In progress: the Central is confirming the operation.",
    "confirmed": "Confirmed by the Central; completion will be recorded next.",
    "completed": "Completed: the operation was completed successfully.",
    "rejected": "Rejected: the Central rejected the operation.",
    "integrationerror": "Integration error: the Central integration failed and will be retried."
  },
  "nextStep": {
    "created": "Next step: wait for the Central's confirmation.",
    "pending": "Next step: the Central confirms the operation; no time is promised.",
    "confirmed": "Next step: completion will be recorded next.",
    "completed": "Next step: no action is needed. Keep the protocol for reference.",
    "rejected": "Next step: correct the reason reported by the Central and request a new portability.",
    "integrationError": "Next step: the Central retries the integration automatically.",
    "unknown": "Next step: I cannot tell from the operation's data."
  },
  "status": {
    "whichProtocol": "Which operation do you want the status of? Provide the protocol (example: PRT-20261128-0001).",
    "notFound": "I found no operation with protocol {{protocol}} in this beneficiary's data.",
    "contextLost": "The operation in context could not be consulted."
  },
  "meaning": {
    "list": "I can explain the meaning of each status: created, in progress, confirmed, completed, rejected, or integration error. Which one would you like to know about?"
  },
  "receipt": {
    "about": "The receipt is the same PDF as on the operations screen and is available when the operation reaches a terminal state (completed or rejected)."
  },
  "trail": {
    "about": "The operation's trail is on the Audit screen: it shows, in order, everything that happened to the operation, without edits."
  },
  "newPortability": {
    "noBeneficiary": "Provide the beneficiary to start a new portability.",
    "confirm": "To start a new portability for {{beneficiary}}, go to the portability flow with the beneficiary already selected."
  },
  "audit": {
    "title": "Conversation trail (audit)",
    "user": "You",
    "assistant": "AI assistant",
    "system": "System",
    "empty": "There is nothing yet in this conversation's trail."
  },
  "unread_one": "{{count}} unread message",
  "unread_other": "{{count}} unread messages"
} as const
