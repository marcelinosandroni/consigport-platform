import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Layout from "./components/Layout";
import { DevBanner } from "./components/DevBanner";
import "@testing-library/jest-dom/vitest";

describe("Payroll Hub panel", () => {
  test("avisa o ambiente DEV/MOCK no trilho, sem poder dispensar", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Layout />
      </MemoryRouter>
    );
    // O aviso vive no rodapé do trilho: visível em toda tela, sem botão de fechar.
    const aviso = screen.getByText("AMBIENTE DEV · MOCK. Não afeta produção.");
    expect(aviso).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /fechar|dispensar/i })).not.toBeInTheDocument();
  });

  test("DevBanner renderiza isoladamente", () => {
    render(<DevBanner />);
    expect(screen.getByText(/^DEV\/MOCK$/)).toBeInTheDocument();
  });
});
