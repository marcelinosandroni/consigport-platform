export const errors = {
  "VALIDATION_ERROR": "Los datos enviados no superaron la validación.",
  "AUTHORIZATION_NOT_FOUND": "Este beneficiario no tiene consentimiento registrado.",
  "AUTHORIZATION_REQUIRED": "Autorice el convenio para continuar.",
  "BENEFICIARY_NOT_FOUND": "La Central no conoce a este beneficiario.",
  "OPERATION_NOT_FOUND": "La operación no existe.",
  "IDEMPOTENCY_KEY_REQUIRED": "La clave de idempotencia es obligatoria.",
  "IDEMPOTENCY_CONFLICT": "Esta operación ya se envió con otro contenido.",
  "INSTALLMENT_NOT_ELIGIBLE": "Una de las cuotas no es elegible.",
  "CENTRAL_UNAVAILABLE": "La Central de Convenios no está disponible.",
  "INTERNAL_ERROR": "Algo se rompió por nuestra parte. Inténtelo de nuevo."
} as const
