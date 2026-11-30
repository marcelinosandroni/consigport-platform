/**
 * El despertar de los servicios.
 *
 * El plan gratuito de Render pone a dormir los servicios: el producto abraza
 * el despertar en vez de esconderlo — avisa, estima y espera junto con quien
 * usa. Las claves viven aquí (tarea 5.6): un dueño por espacio de nombres.
 */

export const wake = {
  /** El aviso principal: el lector de pantalla lo anuncia una vez. */
  waking: 'Los servicios estaban dormidos y están despertando.',
  /** El tiempo estimado, aprendido de los últimos despertares medidos. */
  wakingEta: 'Previsión de {{seconds}} s, aprendida de los últimos despertares.',
  /** La estimación sin historial: el respaldo de 60 s, dicho en pantalla. */
  wakingEtaFallback:
    'Previsión de {{seconds}} s — la plataforma todavía está aprendiendo cuánto tarda el despertar.',
  /** El nombre de la barra de progreso para el lector de pantalla. */
  progress: 'Progreso del despertar',
  /** La falla persistente: el aviso se aparta y ofrece la salida. */
  down: 'Los servicios no respondieron.',
  downBody: 'La API no respondió a los últimos intentos. Intenta de nuevo ahora.',
  retry: 'Intentar de nuevo',
  /** La pantalla que espera los datos mientras los servicios despiertan. */
  hydrating: 'Los datos llegan en cuanto los servicios despierten.',
  skeleton: 'Cargando',
  /** La cola de reejecución de la tarea 5.5. */
  queued: 'Envío guardado: la operación se reenviará una única vez cuando los servicios despierten.',
  replaying: 'Reenviando la operación…',
  replayFailed: 'El reenvío fue rechazado. La operación volvió al formulario.',
} as const