/**
 * Message catalog for English.
 *
 * One file per namespace: each feature owns its keys, so two writers never
 * touch the same file. Rule: SDD/DESIGN.md and backlog task 5.6.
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
import { operations } from './operations.ts'
import { audit } from './audit.ts'
import { chat } from './chat.ts'
import { errors } from './errors.ts'
import { wake } from './wake.ts'

export const en = {
  common,
  nav,
  home,
  guidedFlow,
  language,
  notFound,
  authorization,
  agenda,
  portability,
  operations,
  audit,
  chat,
  errors,
  wake,
} as const
