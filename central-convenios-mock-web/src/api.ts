/**
 * Cliente da API do painel. Toda chamada é mesma origem (/ _panel/* é proxy-
 * reverso do nginx para o mock), então não há CORS.
 *
 * Fontes de atualização ao vivo: SSE em GET /_panel/stream (canais metrics,
 * events, log) com fallback de polling de 5 s. O painel nunca abre WebSocket
 * nem worker persistente (NFR-04).
 */

export interface ChaosState {
  agendaForceError: boolean;
  statusForceTimeout: boolean;
  rejectByMargin: boolean;
  confirmationDelaySeconds: number;
  sleeping: boolean;
}

export interface MinutoContagem {
  minuto: string;
  count: number;
}

export interface LatenciaMs {
  p50: number;
  p95: number;
  samples: number;
}

export interface Totals {
  requests: number;
  errors: number;
}

export interface MetricsResponse {
  windowMinutes: number;
  requestsPerMinute: MinutoContagem[];
  latencyMs: LatenciaMs;
  totals: Totals;
  activePolls: number;
}

export interface HealthCheck {
  name: string;
  status: "UP" | "DEGRADED" | "DOWN";
  detail: string;
}

export interface HealthResponse {
  status: "UP" | "DEGRADED" | "DOWN";
  checks: HealthCheck[];
}

export interface Evento {
  timestamp: string;
  tipo: string;
  ator: string;
  detalhe: string;
}

export interface EntradaDeLog {
  timestamp: string;
  method: string;
  path: string;
  status: number;
  latencyMs: number;
  origin: "backend" | "panel";
}

export interface Beneficiario {
  id: string;
  name: string;
  createdAt: string;
}

export interface Convenio {
  id: string;
  name: string;
  createdAt: string;
}

export interface InstallmentSummary {
  parcelaId: string;
  beneficiarioId: string;
  beneficiarioName: string;
  convenioId: string;
  convenioName: string;
  valor: number;
  dataDesconto: string;
  status: "ABERTA" | "FECHADA";
}

export interface AutorizacaoPanel {
  autorizacaoId: string;
  beneficiarioId: string;
  convenioId: string;
  criadaEm: string;
}

export interface RegistryResponse {
  beneficiaries: Beneficiario[];
  agreements: Convenio[];
  installments: InstallmentSummary[];
  authorizations: AutorizacaoPanel[];
}

export interface LogFilters {
  method?: string;
  statusClass?: string;
  path?: string;
  origin?: string;
}

class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(path: string, init?: {
  method?: string;
  headers?: { [key: string]: string };
  body?: string;
}): Promise<T> {
  const res = await fetch(path, {
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = await res.text();
    }
    const mensagem =
      body && typeof body === "object" && "mensagem" in body
        ? (body as { mensagem: string }).mensagem
        : `Falha ${res.status}`;
    throw new ApiError(mensagem, res.status, body);
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

export const api = {
  chaos: () => request<ChaosState>("/_panel/chaos"),
  applyChaos: (estado: ChaosState) =>
    request<ChaosState>("/_panel/chaos", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(estado),
    }),
  clearChaos: () => request<ChaosState>("/_panel/chaos/reset", { method: "POST" }),
  metrics: () => request<MetricsResponse>("/_panel/metrics"),
  health: () => request<HealthResponse>("/_panel/health"),
  events: () => request<Evento[]>("/_panel/events"),
  logs: (filtros: LogFilters = {}) => {
    const qs = new URLSearchParams();
    if (filtros.method) qs.set("method", filtros.method);
    if (filtros.statusClass) qs.set("statusClass", filtros.statusClass);
    if (filtros.path) qs.set("path", filtros.path);
    if (filtros.origin) qs.set("origin", filtros.origin);
    const url = qs.toString() ? `/_panel/logs?${qs.toString()}` : "/_panel/logs";
    return request<EntradaDeLog[]>(url);
  },
  registry: () => request<RegistryResponse>("/_panel/registry"),
  createBeneficiary: (body: { id: string; name: string }) =>
    request<Beneficiario>("/_panel/beneficiarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  updateBeneficiary: (id: string, name: string) =>
    request<Beneficiario>(`/_panel/beneficiarios/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }),
  deleteBeneficiary: (id: string) => request<void>(`/_panel/beneficiarios/${id}`, { method: "DELETE" }),
  createAgreement: (body: { id: string; name: string }) =>
    request<Convenio>("/_panel/agreements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  updateAgreement: (id: string, name: string) =>
    request<Convenio>(`/_panel/agreements/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }),
  deleteAgreement: (id: string) => request<void>(`/_panel/agreements/${id}`, { method: "DELETE" }),
  createInstallment: (body: {
    parcelaId: string;
    beneficiarioId: string;
    convenioId: string;
    valor: number;
    dataDesconto: string;
    status: "ABERTA" | "FECHADA";
  }) => request<void>("/_panel/installments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }),
  updateInstallment: (id: string, body: {
    valor: number;
    dataDesconto: string;
    status: "ABERTA" | "FECHADA";
  }) => request<void>(`/_panel/installments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }),
  deleteInstallment: (id: string) => request<void>(`/_panel/installments/${id}`, { method: "DELETE" }),
  createAuthorization: (body: { beneficiarioId: string; convenioId: string }) =>
    request<void>("/_panel/authorizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  revokeAuthorization: (id: string) =>
    request<void>(`/_panel/authorizations/${id}`, { method: "DELETE" }),
};

/**
 * Conecta ao canal SSE /_panel/stream. Toda mensagem traz um canal
 * (metrics/events/log) e o payload. Retorna uma função de desconexão.
 */
export function connectStream(
  onEvent: (canal: string, payload: unknown) => void,
): () => void {
  if (typeof EventSource === "undefined") {
    return () => {};
  }
  const source = new EventSource("/_panel/stream");
  source.onmessage = (ev: MessageEvent) => {
    try {
      const payload = JSON.parse(ev.data);
      onEvent(ev.type, payload);
    } catch {
      // ignora mensagens mal-formadas
    }
  };
  source.onerror = () => {
    source.close();
  };
  return () => source.close();
}

export function mensagemDoErro(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e !== null && typeof e === "object") {
    const corpo = (e as { body?: unknown }).body;
    if (corpo !== null && typeof corpo === "object" && "mensagem" in corpo) {
      return String((corpo as { mensagem: unknown }).mensagem);
    }
  }
  return String(e);
}

export { ApiError };

