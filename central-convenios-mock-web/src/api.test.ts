import { describe, expect, test, vi, beforeEach, afterEach } from "vitest";
import { api, type ChaosState } from "./api";

const chaosBody: ChaosState = {
  agendaForceError: true,
  statusForceTimeout: false,
  rejectByMargin: false,
  confirmationDelaySeconds: 2,
  sleeping: false,
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: unknown, init?: unknown) => {
      const url = String(input);
      const method =
        init !== null && typeof init === "object" && "method" in init
          ? String((init as { method?: unknown }).method)
          : "GET";
      if (url.endsWith("/_panel/chaos") && method === "PUT") {
        const corpo =
          init !== null && typeof init === "object" && "body" in init
            ? String((init as { body?: unknown }).body)
            : "{}";
        const body = JSON.parse(corpo);
        if (
          body.confirmationDelaySeconds < 2 ||
          body.confirmationDelaySeconds > 10
        ) {
          return new Response(
            JSON.stringify({
              codigo: "REQUISICAO_INVALIDA",
              mensagem: "O campo confirmationDelaySeconds deve estar entre 2 e 10 segundos.",
            }),
            { status: 400, headers: { "content-type": "application/json" } }
          );
        }
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.endsWith("/_panel/chaos/reset") && method === "POST") {
        return new Response(
          JSON.stringify({
            agendaForceError: false,
            statusForceTimeout: false,
            rejectByMargin: false,
            confirmationDelaySeconds: 2,
            sleeping: false,
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify(chaosBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    })
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api do console de caos", () => {
  test("aplica toggles e devolve o estado aplicado", async () => {
    const aplicado = await api.applyChaos({ ...chaosBody, agendaForceError: true });
    expect(aplicado.agendaForceError).toBe(true);
    const chamada = vi.mocked(fetch).mock.calls.at(-1)! as [string, unknown];
    const corpoInit =
      chamada[1] !== null && typeof chamada[1] === "object" && "body" in chamada[1]
        ? chamada[1]
        : {};
    const corpo =
      corpoInit !== null && typeof corpoInit === "object" && "body" in corpoInit
        ? String((corpoInit as { body?: unknown }).body)
        : "{}";
    const body = JSON.parse(corpo);
    expect(chamada[0]).toBe("/_panel/chaos");
    expect(
      (corpoInit as { method?: string }).method
    ).toBe("PUT");
    expect(body.agendaForceError).toBe(true);
  });

  test("recusa atraso fora de [2, 10] e mantém o anterior", async () => {
    await expect(
      api.applyChaos({ ...chaosBody, confirmationDelaySeconds: 1 })
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      api.applyChaos({ ...chaosBody, confirmationDelaySeconds: 11 })
    ).rejects.toMatchObject({ status: 400 });

    const atual = await api.chaos();
    expect(atual.confirmationDelaySeconds).toBe(2);
  });

  test("limpar tudo restaura os valores padrão", async () => {
    const limpo = await api.clearChaos();
    expect(limpo.agendaForceError).toBe(false);
    expect(limpo.sleeping).toBe(false);
    expect(limpo.confirmationDelaySeconds).toBe(2);
  });
});
