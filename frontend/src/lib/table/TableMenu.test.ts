import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import TableMenu from "./TableMenu.svelte";

const { exit } = vi.hoisted(() => ({
  exit: { can: vi.fn((kind: string) => kind === "forfeit"), ask: vi.fn() },
}));
vi.mock("./exit", () => ({ tableExit: () => exit }));

const { downloadReport } = vi.hoisted(() => ({ downloadReport: vi.fn() }));
vi.mock("./debugReport", () => ({ downloadReport }));

describe("TableMenu", () => {
  it("opens the rules and the settings over the table, and closes them", async () => {
    render(TableMenu, { home: "/escoba", rules: "## Reglas\n\nSe juega a **15**." });
    expect(screen.queryByRole("menu")).toBeNull();
    await fireEvent.click(screen.getByTestId("table-menu"));
    expect(screen.getByRole("menuitem", { name: /Salir/ }).getAttribute("href")).toBe("/escoba");

    await fireEvent.click(screen.getByRole("menuitem", { name: /Reglamento/ }));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByTestId("table-rules").innerHTML).toContain("<strong>15</strong>");
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    await fireEvent.click(screen.getByTestId("table-menu"));
    await fireEvent.click(screen.getByRole("menuitem", { name: /Ajustes/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Sonido");
    expect(dialog.textContent).toContain("Idioma");
    await fireEvent.click(dialog); // a tap outside the panel
    expect(screen.queryByRole("dialog")).toBeNull();

    await fireEvent.click(screen.getByTestId("table-menu"));
    await fireEvent.click(screen.getByRole("menuitem", { name: /Informe/ }));
    expect(downloadReport).toHaveBeenCalledOnce();

    await fireEvent.click(screen.getByTestId("table-menu"));
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    await fireEvent.click(screen.getByTestId("table-menu"));
    await fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("offers what this player may do to end the game, and asks for it", async () => {
    render(TableMenu, { home: "/escoba", rules: "" });
    await fireEvent.click(screen.getByTestId("table-menu"));
    expect(screen.queryByRole("menuitem", { name: /Terminar/ })).toBeNull();
    await fireEvent.click(screen.getByRole("menuitem", { name: /Rendirse/ }));
    expect(exit.ask).toHaveBeenCalledWith("forfeit");
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
