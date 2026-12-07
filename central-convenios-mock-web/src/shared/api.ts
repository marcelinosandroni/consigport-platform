export interface RequestLogEntry {
  timestamp: string
  method: string
  path: string
  status: number
  latencyMs: number
  origem: string
}

export interface LogFilters {
  method: string
  statusClass: string
  path: string
  origem: string
}

export async function fetchLogs(filters: LogFilters): Promise<RequestLogEntry[]> {
  const qs = new URLSearchParams()
  if (filters.method) qs.set('method', filters.method)
  if (filters.statusClass) qs.set('statusClass', filters.statusClass)
  if (filters.path) qs.set('path', filters.path)
  if (filters.origem) qs.set('origem', filters.origem)
  const res = await fetch(`/_panel/logs?${qs}`, { cache: 'no-store' })
  if (!res.ok) {
    throw new Error(`Falha ao buscar o log de requisições (${res.status})`)
  }
  return (await res.json()) as RequestLogEntry[]
}
