import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { POST } = vi.hoisted(() => ({
  POST: vi.fn(async (..._: unknown[]) => ({ error: "stop" as unknown, data: undefined })),
}));
vi.mock("$lib/api/client", () => ({
  api: {
    GET: vi.fn(async (path: string) => ({
      data:
        path === "/api/bots/presets" ? [{ key: "prolijo", name: "Prolijo", settings: {} }] : null,
    })),
    POST,
  },
  errorMessage: () => "error",
}));
vi.mock("$app/navigation", async () => ({ goto: (await import("./testPage.svelte")).goto }));
vi.mock("$app/state", async () => ({ page: (await import("./testPage.svelte")).page }));

import { CHAMPION, ROSTER } from "$lib/bots/roster";
import { coreMarker, teamChampion, teamPicks, teamSpec } from "$lib/bots/teams";
import Page from "./+page.svelte";
import { page } from "./testPage.svelte";

function chooseFormat(name: RegExp) {
  return fireEvent.click(screen.getByRole("radio", { name }));
}

async function created(): Promise<
  { client_bot: string | null; kind: string; marker?: string | null }[]
> {
  POST.mockClear();
  await fireEvent.click(screen.getByRole("button", { name: /Crear|Empezar|Jugar/ }));
  const body = (POST.mock.calls[0][1] as { body: { seats: never[] } }).body;
  return body.seats;
}

describe("new game setup", () => {
  beforeEach(() => {
    localStorage.clear();
    page.url = new URL("http://x/play");
  });

  async function openRivals() {
    await fireEvent.click(screen.getByRole("button", { name: /Bots rivales/ }));
  }

  function back() {
    page.url = new URL("http://x/play");
    return tick();
  }

  it("sits the champion by default in every format, mode and Modo Fiesta", async () => {
    render(Page);
    const champions = {
      reglamento: teamChampion(6),
      redonda: teamChampion(6),
      parejas_pica_pica: teamChampion(4),
      parejas: teamChampion(4),
      pica_pica: CHAMPION.key,
    };
    await fireEvent.click(screen.getByRole("button", { name: /Modo/ }));
    await fireEvent.click(screen.getByRole("radio", { name: /Interactivo/ }));
    await back();
    await fireEvent.click(screen.getByRole("radio", { name: /Caos/ }));
    for (const [format, key] of Object.entries(champions)) {
      await fireEvent.click(document.querySelector(`input[name=format][value=${format}]`)!);
      const bots = (await created()).slice(1);
      expect(bots.map((s) => [s.kind, s.client_bot])).toEqual(bots.map(() => ["client_bot", key]));
    }
  });

  it("offers pica-pica's rated bots as a grid by Elo, the strongest by default", async () => {
    render(Page);
    await chooseFormat(/Pica-pica Mano a mano/);
    expect(screen.getByRole("button", { name: /Bots rivales/ }).textContent).toContain(
      String(ROSTER[0].elo),
    );
    await openRivals();
    const cards = [...document.querySelectorAll<HTMLElement>("[data-value^='rated:']")];
    expect(cards.map((c) => c.dataset.value)).toEqual(ROSTER.map((b) => `rated:${b.key}`));
    expect(cards[0].getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("heading", { name: "Maestros" })).toBeTruthy();
    // Picking a weaker one sets every bot seat.
    await fireEvent.click(cards.at(-1)!);
    await back();
    const seats = await created();
    expect(seats[1]).toMatchObject({ kind: "client_bot", client_bot: ROSTER.at(-1)!.key });
  });

  it("plays parejas with team bots, rated, picked from the grid", async () => {
    render(Page);
    await chooseFormat(/Parejas, solo/);
    let seats = await created();
    const top = teamPicks("parejas")[0];
    expect(seats.slice(1).map((s) => s.client_bot)).toEqual(Array(3).fill(top.key));
    // They wear their style's marker, so everyone at the table tells them apart.
    expect(seats[1].marker).toBe(coreMarker(top.key.slice(5).split("@")[0]));
    await openRivals();
    const cards = [...document.querySelectorAll<HTMLElement>("[data-value^='team:']")];
    expect(cards[0].dataset.value).toBe(top.key);
    expect(cards[0].getAttribute("aria-pressed")).toBe("true");
    expect(cards.length).toBeGreaterThan(8);
    const elos = cards.map((c) => Number(/\d+$/.exec(c.getAttribute("aria-label")!)![0]));
    // Ordered by Elo within each group, and groups go strongest first.
    expect(elos).toEqual([...elos].sort((a, b) => b - a));
    const weakest = cards.at(-1)!;
    await fireEvent.click(weakest);
    await back();
    seats = await created();
    expect(seats.slice(1).map((s) => s.client_bot)).toEqual(Array(3).fill(weakest.dataset.value));
    // One against one: the rated champion again, never a team bot.
    await chooseFormat(/Pica-pica Mano a mano/);
    seats = await created();
    expect(seats[1].client_bot).toBe(CHAMPION.key);
  });

  it("keeps the champion by default and draws bots and characters with the dice", async () => {
    render(Page);
    await chooseFormat(/Pica-pica Mano a mano/);
    expect((await created())[1].client_bot).toBe(ROSTER[0].key);
    const dice = screen.getByRole("button", { name: /Sortear los bots/ });
    const keys = ROSTER.map((b) => b.key);
    const bots = new Set<string | null>();
    const faces = new Set<string | null | undefined>();
    for (let i = 0; i < 30; i++) {
      await fireEvent.click(dice);
      const [me, bot] = (await created()) as { client_bot: string | null; character?: string }[];
      expect(keys).toContain(bot.client_bot);
      expect(bot.character).toBeTruthy();
      expect(bot.character).not.toBe(me.character);
      bots.add(bot.client_bot);
      faces.add(bot.character);
    }
    expect(bots.size).toBeGreaterThan(3);
    expect(faces.size).toBeGreaterThan(2);

    // With partners: one team bot per team.
    await chooseFormat(/Parejas, solo/);
    await fireEvent.click(dice);
    const seats = await created();
    expect(seats.slice(1).every((s) => s.kind === "client_bot" && teamSpec(s.client_bot!))).toBe(
      true,
    );
    expect(seats[1].client_bot).toBe(seats[3].client_bot);
  });

  it("keeps Modo Fiesta on the first screen, off by default, and the mode one level down", async () => {
    render(Page);
    expect((screen.getByRole("radio", { name: /Apagado/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole("radio", { name: /Interactivo/ })).toBeNull();
    let body =
      (POST.mockClear(), await created(), POST.mock.calls[0][1] as { body: { party: unknown } });
    expect(body.body.party).toBeNull();

    await fireEvent.click(screen.getByRole("radio", { name: /Caos/ }));
    body = (await created(), POST.mock.calls[0][1] as { body: { party: unknown } });
    expect(body.body.party).toEqual({ intensity: "caos" });

    // Interactive mode, from its own page: Modo Fiesta stays on.
    await fireEvent.click(screen.getByRole("button", { name: /Modo/ }));
    await fireEvent.click(screen.getByRole("radio", { name: /Interactivo/ }));
    await back();
    body = (await created(), POST.mock.calls[0][1] as { body: { party: unknown; mode?: string } });
    expect(body.body).toMatchObject({ mode: "interactive", party: { intensity: "caos" } });
  });
});
