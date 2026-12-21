/**
 * Catálogo de mensagens do português (Brasil).
 *
 * Um arquivo por namespace: cada feature dona das suas chaves, e duas
 * pessoas (ou dois agentes) mexendo em features diferentes nunca escrevem
 * no mesmo arquivo. Regra: SDD/DESIGN.md e a task 5.6 do backlog.
 */

import { common } from './common.ts'
import { nav } from './nav.ts'
import { home } from './home.ts'
import { guidedFlow } from './guidedFlow.ts'
import { language } from './language.ts'
import { notFound } from './notFound.ts'
import { authorization } from './authorization.ts'
import { agenda } from './agenda.ts'
import { portability } from './portability.ts'
import { simulator } from './simulator.ts'
import { operations } from './operations.ts'
import { audit } from './audit.ts'
import { chat } from './chat.ts'
import { errors } from './errors.ts'
import { myOperations } from './myOperations.ts'
import { search } from './search.ts'
import { wake } from './wake.ts'
import { journey } from './journey.ts'

export const ptBR = {
  common,
  nav,
  home,
  guidedFlow,
  language,
  notFound,
  authorization,
  agenda,
  portability,
  simulator,
  operations,
  audit,
  chat,
  errors,
  wake,
  journey,
  myOperations,
  search,
} as const
