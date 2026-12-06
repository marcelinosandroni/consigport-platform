import { describe, expect, it, vi } from 'vitest'

import { collectAllOperations, type OperationPage } from './collect-all-operations.ts'
import type { components } from '../../../shared/api/schema.ts'

type OperationSummary = components['schemas']['OperationSummary']

const op = (id: string): OperationSummary => ({
  operationId: id,
  protocol: `PRT-20261128-${id.padStart(4, '0')}`,
  beneficiaryId: 'BEN-001',
  status: 'PENDING',
  totalAmount: 0,
  createdAt: '2026-11-28T10:00:00Z',
  updatedAt: '2026-11-28T10:00:00Z',
})

/**
 * The walk that reads the whole catalogue.
 *
 * The list endpoint has no beneficiary filter and caps `size` at 100 while
 * the demo holds 121 rows, so a single first page cannot be the whole set:
 * the beneficiary's own operations are filtered locally, and an operation
 * sitting past page zero must still be reached.
 */
describe('collectAllOperations', () => {
  it('reads every page up to totalPages and stops there', async () => {
    const fetchPage = vi.fn(async (page: number): Promise<OperationPage> =>
      page === 0
        ? { items: [op('a'), op('b')], totalPages: 3 }
        : page === 1
          ? { items: [op('c')], totalPages: 3 }
          : { items: [op('d')], totalPages: 3 },
    )

    const all = await collectAllOperations(fetchPage)

    expect(all.map((operation) => operation.operationId)).toEqual(['a', 'b', 'c', 'd'])
    expect(fetchPage).toHaveBeenCalledTimes(3)
  })

  it('stops at the first empty page when the totals cannot be trusted', async () => {
    // No totalPages at all: only an empty page can end the walk. The guard
    // keeps a lying paginator from looping forever.
    const fetchPage = vi.fn(async (page: number): Promise<OperationPage> =>
      page === 0 ? { items: [op('a')] } : { items: [] },
    )

    const all = await collectAllOperations(fetchPage)

    expect(all.map((operation) => operation.operationId)).toEqual(['a'])
    expect(fetchPage).toHaveBeenCalledTimes(2)
  })

  it('reads a single page unchanged when there is only one', async () => {
    const fetchPage = vi.fn(async (): Promise<OperationPage> => ({
      items: [op('a')],
      totalPages: 1,
    }))

    const all = await collectAllOperations(fetchPage)

    expect(all).toHaveLength(1)
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })
})