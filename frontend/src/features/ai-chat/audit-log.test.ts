import { afterEach, describe, expect, it } from 'vitest'

import {
  appendAuditEntry,
  auditEntryCount,
  clearAuditEntries,
  getAuditEntries,
} from './audit-log.ts'

describe('conversation audit log', () => {
  afterEach(() => {
    clearAuditEntries()
  })

  it('registers every turn of the conversation for audit', () => {
    appendAuditEntry({
      direction: 'user',
      text: 'qual o status da PRT-20261128-0001?',
      protocol: 'PRT-20261128-0001',
    })
    appendAuditEntry({
      direction: 'assistant',
      text: 'O status da operação PRT-20261128-0001 é em andamento.',
      protocol: 'PRT-20261128-0001',
      sources: ['Segundo a operação PRT-20261128-0001, atualizada em 28/11/2026, 10:05.'],
    })

    const entries = getAuditEntries()
    expect(entries).toHaveLength(2)

    expect(entries[0]!.direction).toBe('user')
    expect(entries[0]!.text).toBe('qual o status da PRT-20261128-0001?')
    expect(entries[0]!.protocol).toBe('PRT-20261128-0001')
    expect(entries[0]!.sources).toEqual([])
    expect(entries[1]!.direction).toBe('assistant')
    expect(entries[1]!.sources).toHaveLength(1)
    expect(entries[0]!.id).not.toBe(entries[1]!.id)
    expect(entries[0]!.timestamp).toMatch(/\d{4}-\d{2}-\d{2}T/)
    expect(entries[1]!.timestamp).toMatch(/\d{4}-\d{2}-\d{2}T/)
  })

  it('starts empty for a new tab: nothing is persisted across reloads', () => {
    appendAuditEntry({ direction: 'user', text: 'oi' })

    clearAuditEntries()

    expect(getAuditEntries()).toHaveLength(0)
  })

  it('counts the turns the trail holds', () => {
    expect(auditEntryCount()).toBe(0)

    appendAuditEntry({ direction: 'user', text: 'oi' })
    appendAuditEntry({ direction: 'assistant', text: 'olá' })

    expect(auditEntryCount()).toBe(2)
  })
})
