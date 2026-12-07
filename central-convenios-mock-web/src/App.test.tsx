import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Layout from "./components/Layout";
import { DevBanner } from "./components/DevBanner";
import "@testing-library/jest-dom/vitest";

describe("Payroll Hub panel", () => {
  test("renderiza o banner DEV/MOCK, não dispensável", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Layout />
      </MemoryRouter>
    );
    const banner = screen.getByText(/^DEV\/MOCK$/);
    expect(banner).toBeInTheDocument();
    expect(
      screen.getByText(
        (_node, elemento) =>
          (elemento as HTMLElement).textContent?.startsWith(
            "DEV/MOCK — Afeta apenas o ambiente DEV/MOCK",
          ) ?? false,
      )
    ).toBeInTheDocument();
  });

  test("DevBanner renderiza isoladamente", () => {
    render(<DevBanner />);
    expect(screen.getByText(/^DEV\/MOCK$/)).toBeInTheDocument();
  });
});
