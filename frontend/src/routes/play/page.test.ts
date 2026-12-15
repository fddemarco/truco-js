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
        path === "/api/bots/presets"
          ? [{ key: "prolijo", name: "Prolijo", settings: {} }]
          : path === "/api/bots"
            ? []
            : null,
    })),
    POST,
  },
  errorMessage: () => "error",
}));
vi.mock("$app/navigation", async () => ({ goto: (await import("./testPage.svelte")).goto }));
vi.mock("$app/state", async () => ({ page: (await import("./testPage.svelte")).page }));

import { ROSTER } from "$lib/bots/roster";
import { coreMarker, teamPicks } from "$lib/bots/teams";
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

  it("says where the rated and team bots are when the format has none", async () => {
    render(Page);
    await openRivals();
    expect(screen.getByTestId("rivals-hint").textContent).toMatch(/Pica-pica/);
    expect(screen.queryByRole("button", { name: /Elo|·/ })).toBeNull();
  });

  it("offers strict pica-pica's rated bots as a grid by Elo, the strongest by default", async () => {
    render(Page);
    await chooseFormat(/Pica-pica/);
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

  it("plays strict parejas with team bots, rated, picked from the grid", async () => {
    render(Page);
    await chooseFormat(/Parejas/);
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
    // Back to the reglamento: classic bots again.
    await chooseFormat(/Reglamento/);
    seats = await created();
    expect(seats.slice(1).every((s) => s.kind === "bot")).toBe(true);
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

    // Interactive mode, from its own page: Modo Fiesta turns off and can't be picked.
    await fireEvent.click(screen.getByRole("button", { name: /Modo/ }));
    await fireEvent.click(screen.getByRole("radio", { name: /Interactivo/ }));
    await back();
    expect((screen.getByTestId("party-setup") as HTMLFieldSetElement).disabled).toBe(true);
    expect(screen.getByText(/Solo en modo estricto/)).toBeTruthy();
    body = (await created(), POST.mock.calls[0][1] as { body: { party: unknown } });
    expect(body.body.party).toBeNull();
  });
});
