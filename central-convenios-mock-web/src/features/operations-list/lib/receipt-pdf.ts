/**
 * Comprovante de operação de portabilidade, gerado no cliente.
 *
 * Um PDF 1.4 mínimo, sem dependências: fonte Helvetica (embutida por todo
 * leitor de PDF), página A4 e texto em latim-1. É um artefato de exibição dos
 * dados do contrato — nunca um recibo legalmente assinado.
 */

export type ReceiptData = {
  readonly protocol: string | null
  readonly beneficiaryId: string
  readonly total: string          // já formatado para o leitor
  readonly installments: number
  readonly status: string
  readonly updatedAt: string      // já formatado para o leitor
  readonly issuedAt: string       // já formatado para o leitor
}

const PAGE_WIDTH = 595.28   // A4, pontos
const PAGE_HEIGHT = 841.89
const MARGIN = 54

const HEADER = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'

function escapePdfString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

/** Quebra um texto em linhas que cabem em um número aproximado de caracteres. */
function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const word of text.split(' ')) {
    const candidate = current.length === 0 ? word : `${current} ${word}`
    if (candidate.length > maxChars && current.length > 0) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  if (current.length > 0) {
    lines.push(current)
  }
  return lines.length > 0 ? lines : ['']
}

/**
 * Constrói os bytes do PDF. O fluxo de conteúdo usa a fonte Helvetica com
 * operadores de texto (BT/ET, Td, Tj); tudo o que sai no papel é ASCII, então
 * o fluxo não precisa de compactação nem de codificação binária.
 */
export function generateReceiptPdf(data: ReceiptData): Uint8Array {
  const lines: string[] = []
  const emit = (text: string): void => {
    lines.push(text)
  }

  const titleLines = wrap('Comprovante de operação de portabilidade', 70)
  emit('BT')
  emit('/F1 15 Tf')
  emit(`${MARGIN} ${PAGE_HEIGHT - MARGIN} Td`)
  emit(`(${escapePdfString(titleLines[0] ?? '')}) Tj`)
  titleLines.slice(1).forEach((line) => {
    emit('0 -20 Td')
    emit(`(${escapePdfString(line)}) Tj`)
  })

  emit('0 -26 Td')
  emit('/F1 12 Tf')
  emit(`(${escapePdfString(`Protocolo: ${data.protocol ?? '—'}`)}) Tj`)
  emit('0 -18 Td')
  emit(`(${escapePdfString(`Beneficiário: ${data.beneficiaryId}`)}) Tj`)
  emit('0 -18 Td')
  emit(`(${escapePdfString(`Total: ${data.total}`)}) Tj`)
  emit('0 -18 Td')
  emit(`(${escapePdfString(`Parcelas: ${data.installments}`)}) Tj`)
  emit('0 -18 Td')
  emit(`(${escapePdfString(`Status: ${data.status}`)}) Tj`)
  emit('0 -18 Td')
  emit(`(${escapePdfString(`Atualizado em: ${data.updatedAt}`)}) Tj`)
  emit('0 -26 Td')
  emit(`(${escapePdfString(`Emitido em: ${data.issuedAt}`)}) Tj`)
  emit('0 -30 Td')
  emit('/F1 9 Tf')
  emit(`(${escapePdfString('Este comprovante é uma exibição dos dados do contrato de portabilidade.')}) Tj`)
  emit('0 -12 Td')
  emit(`(${escapePdfString('Não é um documento legalmente assinado. ConsigPort · Dark only · Matrix.')}) Tj`)
  emit('ET')

  const content = lines.join('\n') + '\n'
  const contentBytes = new TextEncoder().encode(content)

  const objects: { number: number; bytes: Uint8Array }[] = []

  const catalog = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`
  objects.push({ number: 1, bytes: new TextEncoder().encode(catalog) })

  const pages = `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`
  objects.push({ number: 2, bytes: new TextEncoder().encode(pages) })

  const page = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  objects.push({ number: 3, bytes: new TextEncoder().encode(page) })

  const font = `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`
  objects.push({ number: 4, bytes: new TextEncoder().encode(font) })

  const contents =
    `5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n${content}endstream\nendobj\n`
  objects.push({ number: 5, bytes: new TextEncoder().encode(contents) })

  // Assemble: header, objetos, tabela xref e trailer.
  const headerBytes = new TextEncoder().encode(HEADER)
  const parts: Uint8Array[] = [headerBytes]
  const offsets: number[] = []

  let pos = headerBytes.byteLength
  objects.forEach((object) => {
    offsets.push(pos)
    parts.push(object.bytes)
    pos += object.bytes.byteLength
  })

  const xrefStart = pos
  const xrefLines: string[] = ['xref', `0 ${objects.length + 1}`]
  xrefLines.push('0000000000 65535 f ')
  offsets.forEach((offset) => {
    xrefLines.push(String(offset).padStart(10, '0') + ' 00000 n ')
  })
  const xref = xrefLines.join('\n') + '\n'
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`

  parts.push(new TextEncoder().encode(xref))
  parts.push(new TextEncoder().encode(trailer))

  const total = parts.reduce((sum, part) => sum + part.byteLength, 0)
  const result = new Uint8Array(total)
  let written = 0
  for (const part of parts) {
    result.set(part, written)
    written += part.byteLength
  }
  return result
}
