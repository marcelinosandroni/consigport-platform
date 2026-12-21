import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { t } from "../i18n";

/**
 * A simulação de falhas é o console de caos: um cartão por cenário, o switch
 * à direita e o botão de limpar tudo. Ligar um cenário chama a API com o
 * estado invertido; o erro de atraso fora da faixa 2–10 s aparece na tela.
 */

const api = vi.hoisted(() => ({
  chaos: vi.fn(),
  applyChaos: vi.fn(),
  clearChaos: vi.fn(),
  metrics: vi.fn(),
}));

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api")>();
  return { ...actual, api: { ...actual.api, ...api } };
});

import { Chaos } from "./Chaos";

const ESTADO = {
  agendaForceError: false,
  statusForceTimeout: false,
  rejectByMargin: false,
  sleeping: false,
  confirmationDelaySeconds: 2,
};

beforeEach(() => {
  vi.clearAllMocks();
  api.chaos.mockResolvedValue(ESTADO);
  api.applyChaos.mockImplementation((novo: typeof ESTADO) => Promise.resolve(novo));
  api.clearChaos.mockResolvedValue(ESTADO);
  api.metrics.mockResolvedValue({
    windowMinutes: 15,
    requestsPerMinute: [],
    latencyMs: { p50: 0, p95: 0, samples: 0 },
    totals: { requests: 0, errors: 0 },
    activePolls: 0,
  });
});

describe("Simulação de falhas", () => {
  test("mostra os quatro cenários com o endpoint afetado", async () => {
    render(<Chaos />);

    expect(
      await screen.findByRole("heading", { name: t("chaos.agendaForceError") }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t("chaos.statusForceTimeout") })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t("chaos.rejectByMargin") })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t("chaos.sleeping") })).toBeInTheDocument();
    expect(screen.getByText("GET /beneficiarios/{id}/agenda")).toBeInTheDocument();
    expect(screen.getByText("todos os endpoints de negócio")).toBeInTheDocument();
  });

  test("sem cenário ativo, o botão de limpar fica desabilitado", async () => {
    render(<Chaos />);

    await screen.findByText(t("page.chaosTitle"));
    expect(screen.getByRole("button", { name: /limpar/i })).toBeDisabled();
    expect(screen.getByText(t("chaos.noScenariosHeader"))).toBeInTheDocument();
  });

  test("ligar um cenário chama a API com o estado invertido", async () => {
    render(<Chaos />);
    await screen.findByRole("heading", { name: t("chaos.agendaForceError") });

    fireEvent.click(screen.getAllByRole("checkbox")[0] as HTMLInputElement);

    await waitFor(() =>
      expect(api.applyChaos).toHaveBeenCalledWith({ ...ESTADO, agendaForceError: true }),
    );
  });

  test("com cenário ativo, o cabeçalho conta e o limpar volta ao estado base", async () => {
    api.chaos.mockResolvedValue({ ...ESTADO, sleeping: true });

    render(<Chaos />);
    await screen.findByRole("heading", { name: t("chaos.sleeping") });

    expect(screen.getByText(`1 ${t("chaos.activeCount")}`)).toBeInTheDocument();
    const limpar = screen.getByRole("button", { name: /limpar/i });
    expect(limpar).toBeEnabled();

    fireEvent.click(limpar);
    await waitFor(() => expect(api.clearChaos).toHaveBeenCalled());
  });

  test("atraso digitado fora da faixa 2–10 s não chama a API e o campo volta ao valor atual", async () => {
    render(<Chaos />);
    await screen.findByText(t("chaos.confirmationDelayDesc"));

    const campo = screen.getByRole("spinbutton") as HTMLInputElement;
    fireEvent.change(campo, { target: { value: "99" } });
    fireEvent.blur(campo);

    expect(api.applyChaos).not.toHaveBeenCalled();
    expect(campo.value).toBe("2");
  });
});
