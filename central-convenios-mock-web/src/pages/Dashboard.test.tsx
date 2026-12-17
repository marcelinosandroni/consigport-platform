import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { t } from "../i18n";

/**
 * O Dashboard é a tela que o operador abre primeiro: quatro KPIs, o gráfico de
 * requisições por minuto, a saúde dos serviços, o stream de eventos e os
 * cenários de caos ativos.
 *
 * O teste é de comportamento: o leitor vê o número, o rótulo e o cenário; não
 * importa em que `<div>` eles moram.
 */

const api = vi.hoisted(() => ({
  metrics: vi.fn(),
  health: vi.fn(),
  chaos: vi.fn(),
  logs: vi.fn(),
  events: vi.fn(),
}));

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api")>();
  return { ...actual, api: { ...actual.api, ...api } };
});

import { Dashboard } from "./Dashboard";

const METRICS = {
  windowMinutes: 15,
  requestsPerMinute: [
    { minuto: "10:45", count: 3 },
    { minuto: "10:46", count: 9 },
  ],
  latencyMs: { p50: 12, p95: 84, samples: 49 },
  totals: { requests: 1234, errors: 2 },
  activePolls: 3,
};

const HEALTH = {
  status: "DEGRADED" as const,
  checks: [
    { name: "store", status: "UP" as const, detail: "memória ok" },
    { name: "chaos", status: "DOWN" as const, detail: "cenário ativo" },
  ],
};

const CHAOS_ATIVO = {
  agendaForceError: true,
  statusForceTimeout: false,
  rejectByMargin: false,
  sleeping: true,
  confirmationDelaySeconds: 2,
};

const LOGS = [
  {
    timestamp: "2026-12-17T13:00:00Z",
    method: "GET",
    path: "/beneficiarios/BEN-001/agenda",
    status: 200,
    latencyMs: 5,
    origin: "backend" as const,
  },
  {
    timestamp: "2026-12-17T13:00:01Z",
    method: "POST",
    path: "/operacoes-portabilidade",
    status: 503,
    latencyMs: 12,
    origin: "backend" as const,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  api.metrics.mockResolvedValue(METRICS);
  api.health.mockResolvedValue(HEALTH);
  api.chaos.mockResolvedValue(CHAOS_ATIVO);
  api.logs.mockResolvedValue(LOGS);
});

describe("Dashboard", () => {
  test("nomeia a página e mostra os quatro KPIs com o número real", async () => {
    render(<Dashboard />);

    expect(await screen.findByText("1.234")).toBeInTheDocument();
    expect(screen.getByText("2 erros")).toBeInTheDocument();
    // "12 ms" também é a latência da linha do log: o KPI e a tabela repetem.
    expect(screen.getAllByText("12 ms").length).toBeGreaterThan(0);
    expect(screen.getAllByText("84 ms").length).toBeGreaterThan(0);
    expect(screen.getByText("49 amostras")).toBeInTheDocument();
    // "3" também é a contagem do primeiro minuto no gráfico.
    expect(screen.getAllByText("3").length).toBeGreaterThan(0);
    expect(screen.getByText(t("dashboard.activePolls"))).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t("page.dashboardTitle") })).toBeInTheDocument();
  });

  test("avisa quando a amostra é pequena para confiar no p50", async () => {
    api.metrics.mockResolvedValue({
      ...METRICS,
      latencyMs: { p50: 12, p95: 84, samples: 7 },
    });

    render(<Dashboard />);

    expect(await screen.findByText("7 amostras")).toBeInTheDocument();
    expect(screen.getByText(t("dashboard.lowConfidence"))).toBeInTheDocument();
  });

  test("mostra a saúde de cada serviço e o contador de serviços de pé", async () => {
    render(<Dashboard />);

    expect(await screen.findByText("store")).toBeInTheDocument();
    expect(screen.getByText("chaos")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText(t("common.statusUp"))).toBeInTheDocument();
    expect(screen.getByText(t("common.statusDown"))).toBeInTheDocument();
  });

  test("lista os cenários de caos ativos e conta quantos são", async () => {
    render(<Dashboard />);

    expect(await screen.findByText(t("chaos.agendaForceError"))).toBeInTheDocument();
    expect(screen.getByText(t("chaos.sleeping"))).toBeInTheDocument();
    expect(screen.queryByText(t("chaos.rejectByMargin"))).not.toBeInTheDocument();
    expect(screen.getByText(`2 ${t("dashboard.active")}`)).toBeInTheDocument();
  });

  test("sem cenário ativo, diz que a Central responde como em produção", async () => {
    api.chaos.mockResolvedValue({ ...CHAOS_ATIVO, agendaForceError: false, sleeping: false });

    render(<Dashboard />);

    expect(await screen.findByText(t("dashboard.noScenarios"))).toBeInTheDocument();
  });

  test("o stream de eventos mostra a linha e destaca o status de erro", async () => {
    render(<Dashboard />);

    const caminho = await screen.findByText("/beneficiarios/BEN-001/agenda");
    expect(caminho).toBeInTheDocument();
    expect(screen.getByText("/operacoes-portabilidade")).toBeInTheDocument();
    expect(screen.getByText("503")).toHaveClass("text-error");
  });

  test("sem log, a tabela avisa que não há entrada", async () => {
    api.logs.mockResolvedValue([]);

    render(<Dashboard />);

    expect(await screen.findByText(t("log.noEntries"))).toBeInTheDocument();
  });
});
