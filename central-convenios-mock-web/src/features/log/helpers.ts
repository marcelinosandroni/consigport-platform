export function statusVariant(status: number) {
  const cls = Math.floor(status / 100)
  if (cls === 2) return 'ok'
  if (cls === 4) return 'warn'
  if (cls === 5) return 'bad'
  return 'neutral'
}

export function statusLabel(status: number): string {
  const cls = Math.floor(status / 100)
  if (cls === 2) return '2xx'
  if (cls === 3) return '3xx'
  if (cls === 4) return '4xx'
  if (cls === 5) return '5xx'
  return String(cls)
}

export function timeOf(ts: string) {
  return new Date(ts).toLocaleTimeString('pt-BR', { hour12: false })
}
