/**
 * Los pasos del flujo de portabilidad.
 *
 * Un archivo por espacio de nombres (regla 5.6): las claves del stepper
 * viven en este archivo y en el de nadie más. La frase de cada paso es una
 * regla, no una promesa: dice lo que el paso exige, en una línea.
 */
export const guidedFlow = {
  "label": "Pasos de la transacción",
  "flow": "flujo determinista",
  "counter": "Paso",
  "current": "Actual",
  "pending": "En espera",
  "done": "Concluido",
  "stepAuthorize": "Autorizar",
  "stepAuthorizeRule": "El consentimiento del beneficiario",
  "stepAuthorizeNote": "Opt-in digital",
  "stepInstallments": "Elegir cuotas",
  "stepInstallmentsRule": "Sólo las elegibles",
  "stepInstallmentsNote": "Selección por cuota",
  "stepAccount": "Cuenta de recepción",
  "stepAccountRule": "Validada una vez",
  "stepAccountNote": "Banco, agencia y cuenta",
  "stepTrack": "Acompañar",
  "stepTrackRule": "Hasta que la Central confirme",
  "stepTrackNote": "Estado por polling"
} as const