import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { t } from "../i18n";

/**
 * O log de requisições é a prova do que a Central respondeu: filtro por
 * método, faixa de status, caminho e origem, com pausa da exibição.
 */

const api = vi.hoisted(() => ({ logs: vi.fn() }));

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api")>();
  return { ...actual, api: { ...actual.api, ...api } };
});

import { Log } from "./Log";

const LINHA = {
  timestamp: "2026-12-17T13:00:00Z",
  method: "POST",
  path: "/operacoes-portabilidade",
  status: 503,
  latencyMs: 12,
  origin: "backend" as const,
};

beforeEach(() => {
  vi.clearAllMocks();
  api.logs.mockResolvedValue([LINHA]);
});

describe("Log de requisições", () => {
  test("mostra a linha pedida e o status de erro", async () => {
    render(<Log />);

    expect(await screen.findByText("/operacoes-portabilidade")).toBeInTheDocument();
    expect(screen.getByText("503")).toBeInTheDocument();
    expect(screen.getByText("POST")).toBeInTheDocument();
    expect(screen.getAllByText(t("log.originBackend")).length).toBeGreaterThan(0);
  });

  test("o filtro de método chega na API", async () => {
    render(<Log />);
    await screen.findByText("/operacoes-portabilidade");

    fireEvent.change(screen.getByPlaceholderText("Método (GET, POST…)"), {
      target: { value: "GET" },
    });

    await waitFor(() =>
      expect(api.logs).toHaveBeenCalledWith({
        method: "GET",
        statusClass: "",
        path: "",
        origin: "",
      }),
    );
  });

  test("o filtro de origem chega na API", async () => {
    render(<Log />);
    await screen.findByText("/operacoes-portabilidade");

    fireEvent.change(screen.getAllByRole("combobox")[1] as HTMLSelectElement, {
      target: { value: "panel" },
    });

    await waitFor(() =>
      expect(api.logs).toHaveBeenCalledWith({
        method: "",
        statusClass: "",
        path: "",
        origin: "panel",
      }),
    );
  });

  test("pausar congela a tela e avisa; retomar volta ao vivo", async () => {
    render(<Log />);
    await screen.findByText("/operacoes-portabilidade");

    fireEvent.click(screen.getByRole("button", { name: t("log.pause") }));
    expect(screen.getByRole("button", { name: t("log.resume") })).toBeInTheDocument();
    expect(screen.getAllByText(t("log.paused")).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: t("log.resume") }));
    expect(screen.getByRole("button", { name: t("log.pause") })).toBeInTheDocument();
  });

  test("limpar filtros zera o formulário e relê a lista", async () => {
    render(<Log />);
    await screen.findByText("/operacoes-portabilidade");

    const metodo = screen.getByPlaceholderText("Método (GET, POST…)");
    fireEvent.change(metodo, { target: { value: "GET" } });
    await waitFor(() => expect(api.logs).toHaveBeenCalled());

    api.logs.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));

    await waitFor(() =>
      expect(api.logs).toHaveBeenCalledWith({
        method: "",
        statusClass: "",
        path: "",
        origin: "",
      }),
    );
    expect((metodo as HTMLInputElement).value).toBe("");
  });

  test("sem linha, avisa que não há entrada", async () => {
    api.logs.mockResolvedValue([]);

    render(<Log />);

    expect(await screen.findByText(t("log.noEntries"))).toBeInTheDocument();
  });
});
