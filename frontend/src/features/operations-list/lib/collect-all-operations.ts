import type { components } from '../../../shared/api/schema.ts'

export type OperationSummary = components['schemas']['OperationSummary']

/** One page of the paged list, as the contract publishes it. */
export type OperationPage = {
  readonly items: readonly OperationSummary[]
  readonly totalPages?: number
}

/** An upper bound on the pages read in one pass: a guard, never hit in practice. */
const MAX_PAGES = 1000

/**
 * Reads every page of the portability-operations catalogue.
 *
 * The list endpoint has no beneficiary filter and the contract caps `size` at
 * `100`, while the demo catalogue holds `121` rows. The screen shows only the
 * beneficiary's own operations and filters/sorts them locally, so the whole
 * catalogue has to be read: a single first page silently hides the rest, and a
 * freshly created operation whose slot falls past page zero stays invisible in
 * "Minhas operações".
 *
 * The walk stops at the contract's `totalPages`, or as soon as a page comes
 * back empty — a guard against a page that lies about its totals.
 *
 * @param fetchPage reads one page (called with `page = 0, 1, …`) and rejects
 *   with the API error when the page cannot be read, so the caller's own error
 *   state still applies.
 * @returns every operation of the catalogue, in the order the pages delivered.
 */
export async function collectAllOperations(
  fetchPage: (page: number) => Promise<OperationPage>,
): Promise<OperationSummary[]> {
  const collected: OperationSummary[] = []
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await fetchPage(page)
    collected.push(...result.items)
    if (result.items.length === 0) {
      break
    }
    if (result.totalPages !== undefined && page + 1 >= result.totalPages) {
      break
    }
  }
  return collected
}