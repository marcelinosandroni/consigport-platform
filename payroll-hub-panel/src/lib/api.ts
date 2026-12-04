type Beneficiario = {
  id: string
  name: string
  cpf: string
  convenioIds: string[]
  createdAt: string
  installmentCount: number
}

type Convenio = {
  id: string
  name: string
  createdAt: string
}

type ErroCentral = {
  codigo: string
  mensagem: string
  timestamp: string
}

class ApiError extends Error {
  status?: number
  body?: string
  constructor(message: string, status?: number, body?: string) {
    super(message)
    this.status = status
    this.body = body
    this.name = 'ApiError'
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    const error = new ApiError(`HTTP ${res.status}`, res.status, body)
    throw error
  }
  return res
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await request(path, init)
  if (res.status === 204) return undefined as unknown as T
  return (await res.json()) as T
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, value)
    }
  }
  const serialized = search.toString()
  return serialized ? `?${serialized}` : ''
}

export const api = {
  listBeneficiarios: (q?: string, convenio?: string) =>
    json<Beneficiario[]>(`/_panel/beneficiarios${query({ q, convenio })}`),
  listConvenios: () => json<Convenio[]>(`/_panel/convenios`),
  createBeneficiario: (payload: { id: string; name: string; cpf: string; convenioIds: string[] }) =>
    json<Beneficiario>('/_panel/beneficiarios', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBeneficiario: (
    id: string,
    payload: { id: string; name: string; cpf: string; convenioIds: string[] },
  ) => json<Beneficiario>(`/_panel/beneficiarios/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  removeBeneficiario: (id: string) => request(`/_panel/beneficiarios/${id}`, { method: 'DELETE' }),
  resetFixtures: () => request('/_admin/reset', { method: 'POST' }),
}

export type { Beneficiario, Convenio, ErroCentral }
export { ApiError }
