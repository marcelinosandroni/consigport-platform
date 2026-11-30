export const audit = {
  "eyebrow": "Auditoría",
  "title": "Traza de eventos",
  "description": "Cada transición de la operación, en el orden en que ocurrió.",
  "empty": "La operación todavía no tiene eventos.",
  "event": "Evento",
  "previousStatus": "Estado anterior",
  "newStatus": "Nuevo estado",
  "details": "Detalle",
  "createdAt": "Cuándo",
  "stateEmpty": "Trilha",
  "stateUnknown": "Operación",
  "stateError": "Consulta",
  "missingOperation": "Indique la operación que desea auditar.",
  "create": "Solicitar portabilidad",
  "noPreviousStatus": "Inicio",
  "rawPayload": "Respuesta de la Central",
  "eventTypes": {
    "OPERATION_CREATED": "Operación creada",
    "OPERATION_SUBMITTED": "Operación enviada",
    "POLL_ATTEMPT": "Consulta de estado",
    "OPERATION_CONFIRMED": "Operación confirmada",
    "OPERATION_REJECTED": "Operación rechazada",
    "ACCOUNT_UPDATED": "Cuenta actualizada",
    "OPERATION_COMPLETED": "Operación completada",
    "INTEGRATION_FAILED": "Fallo de integración"
  }
} as const
