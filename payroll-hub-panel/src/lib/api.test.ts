import { describe, expect, it } from 'vitest'

/* Máscara de CPF usada no formulário de cadastro/edição. */
function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9)
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
}

describe('maskCpf', () => {
  it('applies the Brazilian CPF mask while typing', () => {
    expect(maskCpf('11122233344')).toBe('111.222.333-44')
    expect(maskCpf('11')).toBe('11')
    expect(maskCpf('111.222.333-44')).toBe('111.222.333-44')
    expect(maskCpf('')).toBe('')
  })
})
