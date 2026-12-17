'use client'

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'

import {
  createApiClient,
  getApiLocale,
  readApi,
  resolveApiBaseUrl,
} from '../../../shared/api/client.ts'
import { ApiError } from '../../../shared/api/errors.ts'
import type { components } from '../../../shared/api/schema.ts'
import { navigate } from '../../../framework/navigation.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Card } from '../../../shared/ui/card.tsx'
import { Field } from '../../../shared/ui/field.tsx'
import { SkeletonLine } from '../../../shared/ui/skeleton.tsx'
import { AdvancedSearchModal } from './advanced-search-modal.tsx'
import { BeneficiaryRow } from './beneficiary-row.tsx'
import { getSessionBeneficiary, setSessionBeneficiary } from '../session-beneficiary.ts'

type BeneficiaryPage = components['schemas']['BeneficiaryPage']

const DEBOUNCE_MS = 300
const MIN_CHARS = 2
const PAGE_SIZE = 20

type SearchParams = {
  readonly query?: string
  readonly code?: string
  readonly cpf?: string
  readonly name?: string
  readonly activeAuthorizationOnly?: boolean
  readonly page: number
  readonly size: number
}

/** One page of beneficiaries, fetched from the public contract. */
const fetchPage = async (params: SearchParams): Promise<BeneficiaryPage> => {
  const client = createApiClient(resolveApiBaseUrl(), getApiLocale())
  const outcome = await readApi<BeneficiaryPage>((signal) =>
    client.GET('/api/v1/beneficiaries', {
      params: { query: params },
      signal,
    }) as unknown as Promise<{
      data?: BeneficiaryPage
      error?: unknown
      response?: Response
    }>,
  )
  if (outcome.kind === 'data') return outcome.data
  throw outcome
}

/** The unified input: code, CPF or name, with a modern typeahead. */
export function SearchForm() {
  const { t } = useTranslation()

  const [query, setQuery] = useState('')
  const [advanced, setAdvanced] = useState({
    code: '',
    cpf: '',
    name: '',
    activeAuthorizationOnly: false,
  })
  const [modalOpen, setModalOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  // O campo focado e vazio já mostra o que existe, em ordem alfabética: quem
  // chega sem saber o código escolhe na lista em vez de adivinhar.
  const [browsing, setBrowsing] = useState(false)

  const inputRef = useRef<HTMLInputElement | null>(null)
  const resultsRef = useRef<HTMLUListElement | null>(null)

  const browsingAll = browsing && query.length === 0

  const params: SearchParams = useMemo(
    () => ({
      query: query.length >= MIN_CHARS ? query : browsingAll ? '' : undefined,
      code: advanced.code || undefined,
      cpf: advanced.cpf || undefined,
      name: advanced.name || undefined,
      ...(advanced.activeAuthorizationOnly
        ? { activeAuthorizationOnly: true }
        : {}),
      page: 0,
      size: PAGE_SIZE,
    }),
    [query, advanced, browsingAll],
  )

  // The query travels to the API 300 ms after the last keystroke (FR-02).
  const [debounced, setDebounced] = useState<SearchParams>(params)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(params), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [params])

  const canSearch =
    debounced.query !== undefined ||
    browsingAll ||
    debounced.code !== undefined ||
    debounced.cpf !== undefined ||
    debounced.name !== undefined ||
    debounced.activeAuthorizationOnly === true

  const { data: page, error, isFetching, refetch } = useQuery({
    queryKey: ['beneficiaries', debounced],
    queryFn: () => fetchPage(debounced),
    enabled: canSearch,
  })

  const thrown = (error as unknown) as
    | { readonly kind: 'failure'; readonly failure: ApiError }
    | { readonly kind: 'silence' }
    | undefined
  const failure = thrown?.kind === 'failure' ? thrown.failure : undefined
  const waking = thrown?.kind === 'silence'
  const showing = canSearch && page !== undefined && !waking && !failure
  // Navegando (campo vazio) a lista é alfabética; buscando, a ordem é a do
  // servidor — relevância não se reordena no cliente.
  const items = useMemo(
    () =>
      showing
        ? browsingAll
          ? [...page.items].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
          : page.items
        : [],
    [showing, browsingAll, page],
  )

  // The region of the results exists only when it has something to say: a
  // result, the skeleton, the silence of the Central or its failure. Before
  // that — nobody has typed two characters yet — there is no box at all.
  // Hiding it with `display: none` instead (DESIGN §4b rule 4) took the
  // empty state and the error message to a screen the reader never sees: a
  // search that returns nothing, or that fails, looked like a blank page.
  const hasResults = showing || isFetching || waking || failure !== undefined

  // The selection is the session context of the journey (FR-05, FR-12).
  const selectBeneficiary = useCallback(
    (code: string | undefined) => {
      if (!code) return
      const previous = getSessionBeneficiary()
      setSessionBeneficiary(code)
      // Re-selecting the same beneficiary does not duplicate history.
      if (previous !== code) {
        navigate(`/autorizacao?beneficiaryId=${encodeURIComponent(code)}`)
      }
    },
    [],
  )

  useEffect(() => {
    if (activeIndex < 0 || !resultsRef.current) return
    const option = resultsRef.current.children[activeIndex] as
      | HTMLElement
      | undefined
    if (option?.scrollIntoView) option.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((index) =>
          items.length > 0 && index < items.length - 1 ? index + 1 : index,
        )
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((index) => (index > 0 ? index - 1 : -1))
        return
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        selectBeneficiary(items[activeIndex]?.beneficiaryId)
        setActiveIndex(-1)
        return
      }
      if (event.key === 'Escape') {
        setActiveIndex(-1)
        return
      }
    },
    [items, selectBeneficiary, activeIndex],
  )

  const onAdvancedSubmit = useCallback(() => {
    setModalOpen(false)
    setDebounced(params)
  }, [params])

  return (
    <section className='flex flex-col gap-space-lg'>
      <Card className='flex flex-col gap-space-md p-space-lg'>
        <Field id='search' label={t('search.field.label')} required>
          {(control) => (
            <input
              {...control}
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setBrowsing(true)}
              onBlur={() => setTimeout(() => {
                setActiveIndex(-1)
                setBrowsing(false)
              }, 120)}
              onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) =>
                onKeyDown(event)
              }
              placeholder={t('search.field.placeholder')}
              // A mesma superfície dos demais campos: sem borda e sem fundo o
              // input some no cartão e o que está digitado parece texto solto.
              className='min-h-11 w-full rounded border border-border-prominent bg-surface-base px-space-sm font-mono text-text-primary placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
              autoComplete='off'
              role='combobox'
              aria-expanded={items.length > 0 ? 'true' : 'false'}
            />
          )}
        </Field>

        <div className='flex items-center gap-space-md'>
          <Button
            type='button'
            variant='secondary'
            onClick={() => setModalOpen(true)}
          >
            {t('search.advanced.button')}
          </Button>
        </div>

        {hasResults && (
          <section
            id='search-results'
            role='listbox'
            aria-label={t('search.results.title')}
            ref={resultsRef}
            className='max-h-[340px] overflow-y-auto border border-border-subtle rounded bg-surface-base'
          >
          {waking ? (
            <div className='flex flex-wrap items-center gap-x-space-md gap-y-space-xs p-space-md' role='status'>
              <span className='flex items-center gap-space-sm'>
                <span aria-hidden='true' className='size-2 animate-pulse rounded-full bg-secondary' />
                <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-secondary'>
                  {t('wake.waking')}
                </span>
              </span>
              <p className='text-body-sm text-text-secondary'>
                {t('wake.hydrating')}
              </p>
            </div>
          ) : failure ? (
            <div className='flex flex-col items-start gap-space-md p-space-md' role='alert'>
              <p className='max-w-[64ch] text-body-md text-text-secondary'>
                {t(`errors.${failure.code}`, failure.message)}
              </p>
              <Button type='button' onClick={() => refetch()}>
                {t('search.error.retry')}
              </Button>
            </div>
          ) : showing ? items.length > 0 ? (
            <>
              {browsingAll ? (
              <p className='border-b border-border-subtle px-space-sm py-space-xs font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                {t('search.browseHint')}
              </p>
            ) : null}
            <ul className='m-0 p-0 list-none'>
                {items.map((beneficiary: BeneficiaryPage['items'][number], index: number) => (
                  <BeneficiaryRow
                    key={beneficiary.beneficiaryId}
                    beneficiary={beneficiary}
                    active={activeIndex === index}
                    onSelect={selectBeneficiary}
                  />
                ))}
              </ul>
              {items.length === PAGE_SIZE && (
                <p className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted p-space-sm'>
                  {t('search.limitNotice')}
                </p>
              )}
            </>
          ) : (
            <div className='p-space-md flex flex-col items-start gap-space-sm'>
              <span className='font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                {t('search.empty')}
              </span>
            </div>
          ) : isFetching ? (
            <div className='p-space-md'>
              <SkeletonLine className='w-1/2' />
            </div>
          ) : null}
          </section>
        )}
      </Card>

      <AdvancedSearchModal
        open={modalOpen}
        values={advanced}
        onChange={setAdvanced}
        onSubmit={onAdvancedSubmit}
        onClose={() => setModalOpen(false)}
        submitting={false}
      />
    </section>
  )
}
