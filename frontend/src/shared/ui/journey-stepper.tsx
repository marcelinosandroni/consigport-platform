/**
 * O stepper da jornada, já traduzido.
 *
 * A ordem das etapas é a mesma em todas as telas do fluxo — buscar, autorizar,
 * escolher parcelas, enviar e acompanhar — então ela vive aqui, num lugar só,
 * e cada página só diz em qual etapa está. Mudar a jornada é editar este
 * arquivo, não cinco páginas.
 */

import { StepIndicator } from './step-indicator.tsx'

export type JourneyPosition = 1 | 2 | 3 | 4 | 5

export type JourneyStepperProps = {
  /** Em qual etapa da jornada a pessoa está. */
  readonly current: JourneyPosition
  /** O tradutor da página, já ligado ao namespace do catálogo. */
  readonly t: (key: string) => string
  readonly className?: string
}

export function JourneyStepper({ current, t, className }: JourneyStepperProps) {
  return (
    <StepIndicator
      current={current}
      ariaLabel={t('journey.aria')}
      className={className}
      steps={[
        t('journey.steps.search'),
        t('journey.steps.authorization'),
        t('journey.steps.agenda'),
        t('journey.steps.portability'),
        t('journey.steps.operations'),
      ]}
    />
  )
}
