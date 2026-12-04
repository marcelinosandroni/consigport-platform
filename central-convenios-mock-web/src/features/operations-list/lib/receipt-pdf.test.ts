import { describe, expect, it } from 'vitest'

import { generateReceiptPdf } from './receipt-pdf.ts'

const baseData = {
  protocol: 'PRT-20261123-0001',
  beneficiaryId: 'BEN-001',
  total: 'R$ 750,00',
  installments: 3,
  status: 'COMPLETED',
  updatedAt: '23/11/2026, 10:00',
  issuedAt: '03/12/2026, 14:30',
}

describe('generateReceiptPdf', () => {
  it('produz um documento PDF 1.4 com os dados do comprovante', () => {
    const bytes = generateReceiptPdf(baseData)
    const text = new TextDecoder().decode(bytes)

    expect(text.startsWith('%PDF-1.4')).toBe(true)
    expect(text).toContain('Protocolo: PRT-20261123-0001')
    expect(text).toContain('Beneficiário: BEN-001')
    expect(text).toContain('Total: R$ 750,00')
    expect(text).toContain('Parcelas: 3')
    expect(text).toContain('Status: COMPLETED')
    expect(text).toContain('%%EOF')
  })

  it('mostra um traço quando o protocolo ainda não existe', () => {
    const bytes = generateReceiptPdf({ ...baseData, protocol: null })
    const text = new TextDecoder().decode(bytes)

    expect(text).toContain('Protocolo: —')
  })

  it('retorna bytes que podem virar um Blob de aplicação/pdf', () => {
    const bytes = generateReceiptPdf(baseData)
    const blob = new Blob([bytes as unknown as ArrayBuffer], { type: 'application/pdf' })
    expect(blob.type).toBe('application/pdf')
    expect(blob.size).toBe(bytes.byteLength)
  })
})
