import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createTable, goto } = vi.hoisted(() => ({
  createTable: vi.fn(async (_: unknown): Promise<object> => ({ id: "local.x" })),
  goto: vi.fn(),
}));
vi.mock("$lib/table/create", () => ({ createTable }));
vi.mock("$lib/local/server", () => ({ localGamesAvailable: async () => true }));
vi.mock("$lib/api/client", () => ({ api: { GET: async () => ({ data: null }) } }));
vi.mock("$app/navigation", async () => ({
  goto,
  pushState: (await import("./testNav.svelte")).pushState,
}));
vi.mock("$app/state", async () => ({ page: (await import("./testNav.svelte")).page }));

import { CHAMPION, ROSTER } from "$lib/bots/roster";
import { teamChampion } from "$lib/bots/teams";
import { DEFAULT_PROFILE, updateProfile } from "$lib/profile.svelte";
import { loadAssisted } from "$lib/table/storage";
import LocalSetup from "./LocalSetup.svelte";
import { resetNav } from "./testNav.svelte";

type Table = {
  body: {
    format: string;
    mode: string;
    party: { intensity: string } | null;
    scoring: { target: number } | null;
    seats: { kind: string; name: string; character: string; client_bot?: string }[];
  };
  people: (string | null)[];
  bots: Record<number, string>;
};

const click = (role: string, name: RegExp | string) =>
  fireEvent.click(screen.getByRole(role, { name }));
const menu = () => screen.queryByRole("dialog");

async function started(): Promise<Table> {
  createTable.mockClear();
  await click("button", "Empezar");
  await vi.waitFor(() => expect(createTable).toHaveBeenCalled());
  await vi.waitFor(() => expect(goto).toHaveBeenCalled());
  return createTable.mock.calls[0][0] as Table;
}

describe("partida local", () => {
  beforeEach(() => {
    localStorage.clear();
    resetNav();
    goto.mockClear();
    updateProfile({ ...DEFAULT_PROFILE, name: "Franco", character: "sombra" });
  });

  it("is ready to start: one against one with the champion", async () => {
    render(LocalSetup);
    const table = await started();
    expect(table.body).toMatchObject({
      format: "pica_pica",
      mode: "strict",
      party: null,
      scoring: null,
    });
    expect(table.people).toEqual(["Franco", null]);
    expect(table.bots).toEqual({ 1: CHAMPION.key });
    expect(goto).toHaveBeenCalledWith("/play/local.x");
  });

  it.each([
    ["2 v 2", 4, "parejas_pica_pica"],
    ["3 v 3", 6, "reglamento"],
  ] as const)("plays %s with pica-pica and the champion team", async (label, size, format) => {
    render(LocalSetup);
    await click("radio", label);
    expect(screen.getByTestId("bots").textContent).toContain("Equipo campeón");
    const table = await started();
    expect(table.body.format).toBe(format);
    expect(Object.values(table.bots)).toEqual(Array(size - 1).fill(teamChampion(size)));
  });

  it("customizes in a menu, and remembers it for the next table", async () => {
    const { unmount } = render(LocalSetup);
    await click("button", /Personalizar/);
    expect(screen.queryByRole("switch", { name: "Solo redondas" })).toBeNull(); // 1 v 1
    await click("button", "Cerrar");
    await click("radio", "2 v 2");
    await click("button", /Personalizar/);
    await click("switch", "Solo redondas");
    await click("radio", "15");
    await click("radio", "Interactivo");
    await click("button", "Cerrar");
    expect(menu()).toBeNull();
    const expected = { format: "parejas", mode: "interactive", scoring: { target: 15 } };
    expect((await started()).body).toMatchObject(expected);
    unmount();
    render(LocalSetup);
    expect((await started()).body).toMatchObject(expected);
  });

  it("goes back from the points page to Personalizar", async () => {
    render(LocalSetup);
    await click("button", /Personalizar/);
    await click("button", /Puntos de cada canto/);
    await click("button", "Volver");
    expect(screen.getByRole("dialog", { name: "Personalizar" })).toBeTruthy();
  });

  it("picks Modo Fiesta with one tap", async () => {
    render(LocalSetup);
    await click("button", /Modo Fiesta/);
    await click("button", /Caos/);
    expect(menu()).toBeNull();
    expect(screen.getByRole("button", { name: /Modo Fiesta/ }).textContent).toContain("Caos");
    expect((await started()).body.party).toEqual({ intensity: "caos" });
  });

  it("changes every bot at once, or draws them", async () => {
    render(LocalSetup);
    await fireEvent.click(screen.getByTestId("bots"));
    const easy = ROSTER.find((b) => b.key.endsWith("~50"))!;
    await fireEvent.click(document.querySelector(`[data-value="rated:${easy.key}"]`)!);
    expect(menu()).toBeNull();
    expect((await started()).bots).toEqual({ 1: easy.key });
    const drawn = new Set<string>();
    for (let i = 0; i < 25; i++) {
      await click("button", "Bots al azar");
      drawn.add((await started()).bots[1]);
    }
    expect(drawn.size).toBeGreaterThan(3);
  });

  it("changes one place: a person who shares the device, or another bot", async () => {
    render(LocalSetup);
    await click("radio", "2 v 2");
    const places = () =>
      screen.getAllByRole("button", { name: /Sheriff$|En este dispositivo$|Vos$/ });
    await fireEvent.click(places().at(-1)!);
    await click("radio", "Persona");
    await fireEvent.input(screen.getByLabelText("Nombre"), { target: { value: "Ana" } });
    await click("button", "Cerrar");
    await fireEvent.click(places()[1]);
    await fireEvent.click(within(menu()!).getByRole("button", { name: /Cambiar/ }));
    const grid = within(screen.getByRole("dialog"));
    const other = grid.getAllByRole("button", { name: /Pagador/ })[0];
    await fireEvent.click(other);
    const table = await started();
    expect(table.people).toEqual(["Franco", null, null, "Ana"]);
    expect(table.bots[1]).toBe(other.dataset.value);
    expect(table.bots[2]).toBe(teamChampion(4));
  });

  it("offers the champion's whispers only where it can give them", async () => {
    render(LocalSetup);
    await click("button", /Personalizar/);
    await click("switch", "Susurros del campeón");
    await click("button", "Cerrar");
    await started();
    expect(loadAssisted("local.x")).toBe("whisper");
    await click("radio", "3 v 3");
    await click("button", /Personalizar/);
    expect(screen.queryByRole("switch", { name: "Susurros del campeón" })).toBeNull();
  });

  it("says why it couldn't start", async () => {
    render(LocalSetup);
    createTable.mockResolvedValueOnce({ error: "Sin conexión" });
    await click("button", "Empezar");
    expect((await screen.findByRole("alert")).textContent).toBe("Sin conexión");
    expect(goto).not.toHaveBeenCalled();
  });
});
