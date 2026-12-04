export const chat = {
  "title": "Atención",
  "open": "Abrir atención",
  "close": "Cerrar",
  "greeting": "Hola! Estoy aquí para ayudar con las operaciones de {{beneficiary}}.",
  "inProgress_one": "{{count}} operación en curso",
  "inProgress_other": "{{count}} operaciones en curso",
  "noBeneficiary": "Hola! Puedo ayudar con las operaciones de su beneficiario. Seleccione al beneficiario en la búsqueda para comenzar.",
  "noOperations": "No encontré operaciones en curso para {{beneficiary}}.",
  "input": {
    "placeholder": "Escribe tu duda…"
  },
  "sending": "Enviando…",
  "quick": {
    "human": "Hablar con un agente",
    "receipt": "Descargar comprobante",
    "newPortability": "Nueva portabilidad",
    "trail": "Ver la traza de esta operación",
    "meaningPending": "¿Qué significa PENDENTE?"
  },
  "tooltip": {
    "receiptDisabled": "El comprobante está disponible cuando la operación alcanza un estado terminal."
  },
  "handoff": {
    "title": "Atención humana",
    "body": "Un agente asumió esta conversación. El asistente de IA está en pausa."
  },
  "refusal": {
    "financial": "No puedo dar consejos financieros. Puedo mostrarle los datos de la operación o ponerlo en contacto con un agente.",
    "noData": "No tengo esa información en los datos de la operación.",
    "humanFallback": "¿Quiere hablar con un agente?"
  },
  "source": "Según la operación {{protocol}}, actualizada el {{when}}.",
  "statusLabel": {
    "created": "creada",
    "pending": "en curso",
    "confirmed": "confirmada",
    "completed": "completada",
    "rejected": "rechazada",
    "integrationerror": "con error de integración"
  },
  "statusMeaning": {
    "created": "Creada: la operación fue creada y sigue para la Central.",
    "pending": "En curso: la Central está confirmando la operación.",
    "confirmed": "Confirmada por la Central; la conclusión se registrará a continuación.",
    "completed": "Completada: la operación se completó con éxito.",
    "rejected": "Rechazada: la Central rechazó la operación.",
    "integrationerror": "Error de integración: la integración con la Central falló y se reintentará."
  },
  "nextStep": {
    "created": "Próximo paso: esperar la confirmación de la Central.",
    "pending": "Próximo paso: la Central confirma la operación; no se promete ningún plazo.",
    "confirmed": "Próximo paso: la conclusión se registrará a continuación.",
    "completed": "Próximo paso: ninguna acción es necesaria. Guarde el protocolo para referencia.",
    "rejected": "Próximo paso: corrija el motivo señalado por la Central y solicite una nueva portabilidad.",
    "integrationError": "Próximo paso: la Central reintenta la integración automáticamente.",
    "unknown": "Próximo paso: no puedo decirlo con base en los datos de la operación."
  },
  "status": {
    "whichProtocol": "¿De qué operación quiere saber el estado? Indique el protocolo (ejemplo: PRT-20261128-0001).",
    "notFound": "No encontré una operación con el protocolo {{protocol}} en los datos de este beneficiario.",
    "contextLost": "La operación en contexto no se pudo consultar."
  },
  "meaning": {
    "list": "Puedo explicar el significado de cada estado: creada, en curso, confirmada, completada, rechazada o con error de integración. ¿Cuál quiere saber?"
  },
  "receipt": {
    "about": "El comprobante es el mismo PDF de la pantalla de operaciones y está disponible cuando la operación alcanza un estado terminal (completada o rechazada)."
  },
  "trail": {
    "about": "La traza de la operación está en la pantalla de Auditoría: muestra, en orden, todo lo que sucedió con la operación, sin ediciones."
  },
  "newPortability": {
    "noBeneficiary": "Indique al beneficiario para iniciar una nueva portabilidad.",
    "confirm": "Para iniciar una nueva portabilidad para {{beneficiary}}, acceda al flujo de portabilidad con el beneficiario ya seleccionado."
  },
  "audit": {
    "title": "Traza de la conversación (auditoría)",
    "user": "Usted",
    "assistant": "Asistente de IA",
    "system": "Sistema",
    "empty": "Aún no hay nada en la traza de esta conversación."
  },
  "unread_one": "{{count}} mensaje sin leer",
  "unread_other": "{{count}} mensajes sin leer"
} as const
