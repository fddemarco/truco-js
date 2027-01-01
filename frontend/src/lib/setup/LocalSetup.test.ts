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

import { CHARACTER_NAMES } from "$lib/avatar/avatar";
import { CHAMPION, ROSTER } from "$lib/bots/roster";
import { teamChampion } from "$lib/bots/teams";
import { flags, type Flags } from "$lib/flags";
import { DEFAULT_PROFILE, updateProfile } from "$lib/profile.svelte";
import { setStory } from "$lib/story/story.svelte";
import LocalSetup from "./LocalSetup.svelte";
import { setupOf } from "./games";
import { SAMPLES } from "./samples";
import { resetNav } from "./testNav.svelte";

type Table = {
  path: string;
  body: {
    format: string;
    mode: string;
    party: { intensity: string } | null;
    scoring: { target: number } | null;
    seats: { kind: string; name: string; character: string; client_bot?: string; level?: string }[];
    [option: string]: unknown;
  };
  people: (string | null)[];
  bots: Record<number, string>;
  team?: number[];
};

const open = (game = "truco") => render(LocalSetup, { game: setupOf(game) });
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
    open();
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

  it("seats only the bots that the story has opened, and says who opens the next one", async () => {
    (flags as Flags).story = true;
    setStory({ hero: "novato", won: [] });
    try {
      const { unmount } = open();
      expect(screen.getByTestId("bots").textContent).toContain("Envidioso");
      await click("button", /Cambiar/);
      expect(within(menu()!).getAllByRole("listitem")).toHaveLength(3);
      const shut = within(menu()!).getByRole<HTMLButtonElement>("button", { name: /Maníaco/ });
      expect(shut.disabled).toBe(true);
      expect(shut.textContent).toContain("Ganale a Chispita");
      await click("button", "Cerrar");
      expect((await started()).bots).toEqual({ 1: "envidioso" });
      await click("radio", "2 v 2");
      expect(Object.values((await started()).bots).join()).toMatch(/^(team:envidioso@\w+,?){3}$/);
      unmount();
      // Later, the strongest one open.
      setStory({ hero: "novato", won: ["barrial"] });
      open();
      expect((await started()).body.seats).toHaveLength(4);
      await click("radio", "1 v 1");
      expect((await started()).bots).toEqual({ 1: "deep-32-long~50" });
    } finally {
      (flags as Flags).story = false;
      setStory({});
    }
  });

  it.each([
    ["2 v 2", 4, "parejas_pica_pica"],
    ["3 v 3", 6, "reglamento"],
  ] as const)("plays %s with pica-pica and the champion team", async (label, size, format) => {
    open();
    await click("radio", label);
    expect(screen.getByTestId("bots").textContent).toContain("Campeón mundial");
    const table = await started();
    expect(table.body.format).toBe(format);
    expect(Object.values(table.bots)).toEqual(Array(size - 1).fill(teamChampion()));
  });

  it("plays strict where there is no interactive mode, whatever was kept", async () => {
    localStorage.setItem("tableSetup", JSON.stringify({ size: 2, mode: "interactive" }));
    open();
    await click("button", /Personalizar/);
    expect(screen.queryByRole("radio", { name: "Interactivo" })).toBeNull();
    await click("button", "Cerrar");
    expect((await started()).body).toMatchObject({ mode: "strict" });
  });

  it("customizes in a menu, and remembers it for the next table", async () => {
    (flags as Flags).interactive = true;
    const { unmount } = open();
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
    open();
    expect((await started()).body).toMatchObject(expected);
    (flags as Flags).interactive = false;
  });

  it("plays a version of truco, and its variants one by one", async () => {
    open();
    await click("button", /Personalizar/);
    await click("radio", "Bonaerense");
    await click("button", "Cerrar");
    expect(screen.getByRole("button", { name: /Personalizar/ }).textContent).toContain(
      "Bonaerense",
    );
    const scoring = {
      target: 40,
      chains: [],
      falta: "reglamento",
      flor: true,
      early_mazo: 2,
      pica_pica: "suma",
    };
    expect((await started()).body.scoring).toEqual(scoring);

    await click("button", /Personalizar/);
    await click("button", /^Variantes/);
    await click("switch", "Flor");
    await click("radio", /Siempre el partido/);
    await click("button", "Volver");
    const versions = screen.getByRole("radiogroup", { name: "Versión del truco" });
    expect(within(versions).queryByRole("radio", { checked: true })).toBeNull(); // a mix
    await click("button", "Cerrar");
    expect((await started()).body.scoring).toEqual({ ...scoring, flor: false, falta: "partido" });
  });

  it("scores the pica-pica by difference, where there is pica-pica", async () => {
    open();
    const toggle = { name: "Pica-pica por diferencia" };
    const custom = () => screen.getByRole("button", { name: /Personalizar/ }).textContent;
    await click("button", /Personalizar/);
    await click("button", /^Variantes/);
    expect(screen.queryByRole("switch", toggle)).toBeNull(); // 1 v 1: a single duelo
    await click("button", "Cerrar");

    await click("radio", "3 v 3");
    await click("button", /Personalizar/);
    await click("button", /^Variantes/);
    await click("switch", toggle.name);
    await click("button", "Cerrar");
    expect((await started()).body.scoring).toMatchObject({ pica_pica: "diferencia" });
    expect(custom()).not.toContain("Reglamento");
    const mixed = custom();

    // Kept for the next table with pica-pica, and not counted where there is none.
    await click("radio", "2 v 2");
    expect(custom()).toBe(mixed);
    await click("radio", "1 v 1");
    expect(custom()).not.toBe(mixed);
  });

  it("goes back from the points page to Personalizar", async () => {
    open();
    await click("button", /Personalizar/);
    await click("button", /Puntos de cada canto/);
    await click("button", "Volver");
    expect(screen.getByRole("dialog", { name: "Personalizar" })).toBeTruthy();
  });

  it("picks Modo Fiesta with one tap", async () => {
    open();
    await click("button", /Modo Fiesta/);
    await click("button", /Caos/);
    expect(menu()).toBeNull();
    expect(screen.getByRole("button", { name: /Modo Fiesta/ }).textContent).toContain("Caos");
    expect((await started()).body.party).toEqual({ intensity: "caos" });
  });

  it.each(["truco", "escoba"])("has no Modo Fiesta in %s without its flag", async (game) => {
    const switches = flags as Flags;
    // Left on by the last table, from when there was one.
    localStorage.setItem("tableSetup", JSON.stringify({ party: "caos" }));
    localStorage.setItem(
      "setup:escoba",
      JSON.stringify({ options: { party: { intensity: "caos" } } }),
    );
    switches.party = false;
    try {
      open(game);
      expect(screen.queryByRole("button", { name: /Modo Fiesta/ })).toBeNull();
      expect((await started()).body.party ?? null).toBeNull();
    } finally {
      switches.party = true;
    }
  });

  it("changes every bot at once, or draws them", async () => {
    open();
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

  it("shows every Elo to the nearest 100", async () => {
    open();
    await fireEvent.click(screen.getByTestId("bots"));
    for (const bot of ROSTER.filter((b) => b.title)) {
      const button = document.querySelector(`[data-value="rated:${bot.key}"]`)!;
      expect(button.textContent).toContain(String(Math.round(bot.elo / 100) * 100));
    }
    const shown = [...menu()!.textContent!.matchAll(/\d{3,4}/g)].map(([elo]) => Number(elo));
    expect(shown.length).toBeGreaterThan(3);
    expect(shown.filter((elo) => elo % 100)).toEqual([]);
  });

  it("changes one place: another bot, and nobody else on this device", async () => {
    open();
    await click("radio", "2 v 2");
    const places = () => screen.getAllByRole("button", { name: /Campeón mundial$/ });
    await fireEvent.click(places().at(-1)!);
    expect(within(menu()!).queryByRole("radio", { name: "Persona" })).toBeNull();
    await click("button", "Cerrar");
    await fireEvent.click(places()[0]);
    await fireEvent.click(within(menu()!).getByRole("button", { name: /Cambiar/ }));
    const grid = within(screen.getByRole("dialog"));
    const other = grid.getAllByRole("button", { name: /Pagador/ })[0];
    await fireEvent.click(other);
    const table = await started();
    expect(table.people).toEqual(["Franco", null, null, null]);
    expect(table.bots[1]).toBe(other.dataset.value);
    expect(table.bots[2]).toBe(teamChampion());
  });

  it("plays a whole team, on tables with partners only", async () => {
    const { unmount } = open();
    await click("button", /Personalizar/);
    expect(screen.queryByRole("switch", { name: "Jugar por todo el equipo" })).toBeNull(); // 1 v 1
    await click("button", "Cerrar");
    await click("radio", "3 v 3");
    await click("button", /Personalizar/);
    await click("switch", "Jugar por todo el equipo");
    await click("button", "Cerrar");
    expect(screen.getAllByRole("button", { name: /Franco.*Tu lugar$/s })).toHaveLength(3);
    const table = await started();
    expect(table.team).toEqual([0, 2, 4]);
    // One player, one name for all of them.
    expect(table.people).toEqual(["Franco", null, "Franco", null, "Franco", null]);
    // Their rivals see all of their own team's cards too.
    expect(table.bots).toEqual({ 1: "team:shared", 3: "team:shared", 5: "team:shared" });
    unmount();
    open(); // one against one there is no team to play
    await click("radio", "1 v 1");
    expect((await started()).team).toBeUndefined();
  });

  it("changes this player's character, and not their username", async () => {
    open();
    await click("button", /Franco/);
    expect(within(menu()!).queryByRole("textbox")).toBeNull();
    await click("button", "Voltio");
    expect((await started()).body.seats[0]).toMatchObject({ name: "Franco", character: "voltio" });
  });

  it("goes by the character's name for a player without one", async () => {
    updateProfile({ ...DEFAULT_PROFILE, name: "", character: "sombra" });
    open();
    expect((await started()).people[0]).toBe(CHARACTER_NAMES.sombra);
  });

  it("says why it couldn't start", async () => {
    open();
    createTable.mockResolvedValueOnce({ error: "Sin conexión" });
    await click("button", "Empezar");
    expect((await screen.findByRole("alert")).textContent).toBe("Sin conexión");
    expect(goto).not.toHaveBeenCalled();
  });
});

describe("partida local of the other card games", () => {
  beforeEach(() => {
    localStorage.clear();
    resetNav();
    goto.mockClear();
    updateProfile({ ...DEFAULT_PROFILE, name: "Franco", character: "sombra" });
  });

  it.each(Object.entries(SAMPLES))(
    "%s is ready to start against its champion",
    async (game, { options, places, bot }) => {
      open(game);
      expect(screen.getByTestId("bots").textContent).toContain("Campeón");
      const table = await started();
      expect(table.path).toBe(`/api/${game}`);
      expect(table.body).toMatchObject({ ...options, assisted: false });
      expect(table.people).toEqual(["Franco", ...Array(places - 1).fill(null)]);
      const rest = table.body.seats.slice(1);
      if (bot) expect(table.bots).toEqual({ 1: bot });
      else expect(rest.every((s) => s.kind === "bot" && s.level === "dificil")).toBe(true);
      expect(new Set(table.body.seats.map((s) => s.character)).size).toBe(places);
    },
  );

  it("customizes each with its own options, and remembers them", async () => {
    const { unmount } = open("chinchon");
    await click("radio", "4");
    await click("button", /Personalizar/);
    await click("radio", "40");
    await click("radio", "101");
    await click("switch", "Menos diez");
    await click("switch", "Reenganche");
    await click("switch", "Con pistas");
    await click("button", "Cerrar");
    const button = screen.getByRole("button", { name: /Personalizar/ }).textContent;
    expect(button).toContain("40 cartas, a 101, sin menos diez, reenganche, con pistas");
    const options = { deck: 40, limit: 101, menos_diez: false, reenganche: true, assisted: true };
    expect((await started()).body).toMatchObject(options);
    unmount();
    open("chinchon");
    const again = await started();
    expect(again.body).toMatchObject(options);
    expect(again.people).toHaveLength(4);
  });

  it("starts as usual when what was stored can't be played", async () => {
    localStorage.setItem(
      "setup:escoba",
      JSON.stringify({ options: { format: "seis", target: 7 }, bots: { all: "bot:gone" } }),
    );
    open("escoba");
    const table = await started();
    expect(table.body).toMatchObject({ format: "mano_a_mano", target: 30 });
    expect(table.bots).toEqual({ 1: "pimc" });
  });

  it("plays Modo Fiesta with the server's strongest bot, and says so", async () => {
    open("escoba");
    await click("button", /Modo Fiesta/);
    expect(menu()!.textContent).toContain("juegan con el bot difícil");
    await click("button", /^Caos/);
    const table = await started();
    expect(table.body.party).toEqual({ intensity: "caos" });
    expect(table.body.seats[1]).toMatchObject({ kind: "bot", level: "dificil" });
    expect(table.bots).toEqual({});
  });

  it("shows partners in escoba's 2 v 2 only", async () => {
    open("escoba");
    expect(screen.queryByText("Equipo 1")).toBeNull();
    await click("radio", "2 v 2");
    expect(screen.getByText("Equipo 1")).toBeTruthy();
    await click("radio", "De a 3");
    expect(screen.queryByText("Equipo 1")).toBeNull();
    expect((await started()).people).toEqual(["Franco", null, null]);
  });

  it("picks bots for everyone, or draws them", async () => {
    open("escoba");
    await fireEvent.click(screen.getByTestId("bots"));
    expect(screen.queryByRole("button", { name: /Todos los bots/ })).toBeNull(); // all in sight
    await fireEvent.click(document.querySelector('[data-value="level:facil"]')!);
    expect((await started()).body.seats[1]).toMatchObject({ kind: "bot", level: "facil" });
    const drawn = new Set<string>();
    for (let i = 0; i < 25; i++) {
      await click("button", "Bots al azar");
      const bot = (await started()).body.seats[1];
      drawn.add(bot.client_bot ?? bot.level!);
    }
    expect(drawn.size).toBeGreaterThan(2);
  });

  it("seats a person who shares the device", async () => {
    open("escoba");
    await click("radio", "2 v 2");
    await fireEvent.click(screen.getAllByRole("button", { name: /Contador$/ }).at(-1)!);
    await click("radio", "Persona");
    await fireEvent.input(screen.getByLabelText("Nombre"), { target: { value: "Ana" } });
    await click("button", "Cerrar");
    expect(screen.getAllByRole("button", { name: /En este dispositivo$/ })).toHaveLength(2);
    expect((await started()).people).toEqual(["Franco", null, null, "Ana"]);
  });

  it("has no one else on this device where the game is a race, nor Modo Fiesta", async () => {
    open("chancho");
    expect(screen.queryByRole("button", { name: /Modo Fiesta/ })).toBeNull();
    await fireEvent.click(screen.getAllByRole("button", { name: /Difícil$/ })[0]);
    expect(within(menu()!).queryByRole("radio", { name: "Persona" })).toBeNull();
  });
});
