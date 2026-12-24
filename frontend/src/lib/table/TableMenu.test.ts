import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import type { Guide } from "$lib/guide/guide";
import TableMenu from "./TableMenu.svelte";

const { exit } = vi.hoisted(() => ({
  exit: { can: vi.fn((kind: string) => kind === "forfeit"), ask: vi.fn() },
}));
vi.mock("./exit", () => ({ tableExit: () => exit }));

const { downloadReport } = vi.hoisted(() => ({ downloadReport: vi.fn() }));
vi.mock("./debugReport", () => ({ downloadReport }));

const text = { es: "Tocá una carta", en: "Tap a card" };
const guide: Guide = {
  controls: [text],
  examples: [{ title: text, body: text, lines: [{ label: text, value: 1 }] }],
};

describe("TableMenu", () => {
  it("opens the rules and the settings over the table, and closes them", async () => {
    render(TableMenu, { home: "/escoba", guide, rules: "## Reglas\n\nSe juega a **15**." });
    expect(screen.queryByRole("menu")).toBeNull();
    await fireEvent.click(screen.getByTestId("table-menu"));
    expect(screen.getByRole("menuitem", { name: /Salir/ }).getAttribute("href")).toBe("/escoba");

    await fireEvent.click(screen.getByRole("menuitem", { name: /Cómo jugar/ }));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByTestId("table-rules").innerHTML).toContain("<strong>15</strong>");
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    await fireEvent.click(screen.getByTestId("table-menu"));
    await fireEvent.click(screen.getByRole("menuitem", { name: /Ajustes/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.parentElement).toBe(document.body); // so no control of the table covers it
    expect(screen.getByRole("slider", { name: "Música" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("tab", { name: "Juego" }));
    expect(screen.getByRole("region", { name: "Idioma" })).toBeTruthy();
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
    render(TableMenu, { home: "/escoba", guide, rules: "" });
    await fireEvent.click(screen.getByTestId("table-menu"));
    expect(screen.queryByRole("menuitem", { name: /Terminar/ })).toBeNull();
    await fireEvent.click(screen.getByRole("menuitem", { name: /Rendirse/ }));
    expect(exit.ask).toHaveBeenCalledWith("forfeit");
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
