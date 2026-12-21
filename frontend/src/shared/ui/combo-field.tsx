'use client'

import { useMemo, useRef, useState } from 'react'

import { Field } from './field.tsx'

/**
 * Um campo de texto com sugestões.
 *
 * Digitar preenche o valor e filtra a lista; focar o campo vazio mostra todas
 * as opções em ordem alfabética — quem chega sem saber o código escolhe na
 * lista em vez de adivinhar. A seta, o Enter e o Escape funcionam como num
 * combobox, e o clique preenche o campo.
 *
 * O campo continua sendo um `<input>` com `name`: o formulário funciona sem
 * JavaScript, e o que a lista faz é só poupar digitação.
 */

export type ComboOption = {
  readonly value: string
  readonly label: string
  /** Uma linha secundária em mono: o código, o convênio, o CPF mascarado. */
  readonly hint?: string
}

export type ComboFieldProps = {
  readonly id: string
  readonly name: string
  readonly label: string
  readonly placeholder?: string
  readonly required?: boolean
  readonly error?: string
  readonly hint?: string
  readonly options: readonly ComboOption[]
  readonly defaultValue?: string
  /** Quando informado, o campo é controlado pelo pai. */
  readonly value?: string
  readonly onChange?: (value: string) => void
  /** Chamado quando uma opção é escolhida (clique ou Enter). */
  readonly onPick?: (option: ComboOption) => void
  /** Nome acessível da lista de sugestões. */
  readonly listLabel: string
  /** Texto acima da lista quando o campo está vazio. */
  readonly emptyQueryHint?: string
}

export function ComboField({
  id,
  name,
  label,
  placeholder,
  required = false,
  error,
  hint,
  options,
  defaultValue,
  value: controlledValue,
  onChange,
  onPick,
  listLabel,
  emptyQueryHint,
}: ComboFieldProps) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? '')
  const controlled = controlledValue !== undefined
  const value = controlled ? controlledValue : internalValue
  const setValue = (next: string) => {
    if (!controlled) setInternalValue(next)
    onChange?.(next)
  }
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const matches = useMemo(() => {
    const term = value.trim().toLowerCase()
    const pool = term.length === 0
      ? options
      : options.filter(
          (option) =>
            option.value.toLowerCase().includes(term) ||
            option.label.toLowerCase().includes(term),
        )
    // A lista é sempre alfabética: quem procura não deveria decorar a ordem
    // em que o servidor devolveu.
    return [...pool].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
  }, [options, value])

  const pick = (option: ComboOption) => {
    setValue(option.value)
    setOpen(false)
    setActive(-1)
    onPick?.(option)
    inputRef.current?.focus()
  }

  return (
    <div className='relative'>
      <Field id={id} label={label} error={error} hint={hint} required={required}>
        {(control) => (
          <input
            {...control}
            ref={inputRef}
            type='text'
            role='combobox'
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-autocomplete='list'
            autoComplete='off'
            name={name}
            value={value}
            placeholder={placeholder}
            onChange={(event) => {
              setValue(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setOpen(true)
                setActive((index) => Math.min(index + 1, matches.length - 1))
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((index) => Math.max(index - 1, 0))
              }
              if (event.key === 'Enter' && open && active >= 0 && matches[active]) {
                event.preventDefault()
                pick(matches[active])
              }
              if (event.key === 'Escape') {
                setOpen(false)
                setActive(-1)
              }
            }}
            className={[
              'min-h-11 w-full rounded border bg-surface-base px-space-sm',
              'text-body-md text-text-primary placeholder:text-text-muted',
              'border-border-subtle focus-visible:border-primary',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              error ? 'border-error' : '',
            ].join(' ')}
          />
        )}
      </Field>

      {open && matches.length > 0 ? (
        <div className='absolute z-30 mt-space-xs w-full overflow-hidden rounded border border-border-subtle bg-surface-raised shadow-none'>
          {value.trim().length === 0 && emptyQueryHint ? (
            <p className='border-b border-border-subtle px-space-sm py-space-xs font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
              {emptyQueryHint}
            </p>
          ) : null}
          <ul id={`${id}-list`} role='listbox' aria-label={listLabel} className='m-0 max-h-[260px] list-none overflow-y-auto p-0'>
            {matches.map((option, index) => (
              <li
                key={option.value}
                role='option'
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(option)}
                className={[
                  'flex cursor-pointer items-center justify-between gap-space-md px-space-sm py-space-xs',
                  index === active ? 'bg-primary/8 text-text-primary' : 'text-text-secondary hover:bg-surface-container',
                ].join(' ')}
              >
                <span className='truncate text-body-sm text-text-primary'>{option.label}</span>
                {option.hint ? (
                  <span className='shrink-0 font-mono text-label-mono uppercase tracking-[0.06em] text-text-muted'>
                    {option.hint}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
