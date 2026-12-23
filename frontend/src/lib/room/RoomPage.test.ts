import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView, RoomSeat, RoomView } from "$lib/api/client";

const { GET, POST, PUT, DELETE, goto } = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PUT: vi.fn(),
  DELETE: vi.fn(),
  goto: vi.fn(),
}));
vi.mock("$lib/api/client", () => ({
  api: { GET, POST, PUT, DELETE },
  errorMessage: (e: { detail?: string } | undefined) => e?.detail ?? "Request failed",
}));
vi.mock("$lib/audio.svelte", () => ({ play: vi.fn(), sfxFor: () => null }));
vi.mock("$app/navigation", async () => ({
  goto,
  pushState: (await import("$lib/setup/testNav.svelte")).pushState,
}));
vi.mock("$app/state", async () => ({ page: (await import("$lib/setup/testNav.svelte")).page }));

import { CHAMPION, ROSTER } from "$lib/bots/roster";
import { teamChampion } from "$lib/bots/teams";
import { DEFAULT_PROFILE, updateProfile } from "$lib/profile.svelte";
import { resetNav } from "$lib/setup/testNav.svelte";
import { loadHost, loadHostedBots, loadRoom, loadTokens, saveRoom } from "$lib/table/storage";
import { enterGame } from "./room.svelte";
import RoomPage from "./RoomPage.svelte";

const seat = (i: number, name: string, over: Partial<RoomSeat> = {}): RoomSeat => ({
  seat: i,
  id: `m${i}`,
  name,
  character: "sombra",
  marker: null,
  kind: "human",
  joined: true,
  online: true,
  forfeit_at: null,
  place: i,
  host: i === 0,
  bot: null,
  ...over,
});

let version = 1;
function room(over: Partial<RoomView> = {}): RoomView {
  const format = over.places === 4 ? "parejas_pica_pica" : "pica_pica";
  return {
    id: "r1",
    game: "truco",
    room: true,
    version: version++,
    server_ms: Date.now(),
    started: false,
    me: 0,
    step: 0,
    places: 2,
    lobby_until: Date.now() + 200_000,
    seats: [seat(0, "Ana")],
    options: {
      game: "truco",
      mode: "strict",
      format,
      scoring: null,
      party: null,
      team_names: ["Los Horneros", "Las Calandrias"],
      speed: null,
    },
    ...over,
  } as unknown as RoomView;
}

const ok = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) });
/** What the server has: the room every look and every change answers with. */
let now: unknown;
const calls = (fn: typeof POST, end: string) =>
  fn.mock.calls.filter(([path]) => path.endsWith(end)).map(([, init]) => init);

async function open(view: RoomView, token: string | null = "t") {
  now = view;
  if (token) saveRoom("r1", token);
  const onStarted = vi.fn();
  render(RoomPage, { gameId: "r1", onStarted });
  await screen.findByTestId("room");
  return onStarted;
}
const click = (role: string, name: RegExp | string) =>
  fireEvent.click(screen.getByRole(role, { name }));

beforeEach(() => {
  localStorage.clear();
  resetNav();
  goto.mockReset();
  for (const fn of [GET, POST, PUT, DELETE]) fn.mockReset();
  GET.mockImplementation(async (path: string) => ok(path.endsWith("presets") ? [] : now));
  POST.mockImplementation(async () => ok(now));
  PUT.mockImplementation(async () => ok(now));
  DELETE.mockImplementation(async () => ok(now));
  updateProfile({ ...DEFAULT_PROFILE, name: "Ana", character: "sombra" });
});

describe("the host's room", () => {
  it("shows who is here and starts with bots in the free places", async () => {
    await open(room());
    expect(screen.getByRole("heading", { name: "Sala de Ana" })).toBeTruthy();
    expect(screen.getByRole("timer").textContent).toMatch(/3:(19|20)$/);
    await click("button", "Empezar con 1 bot");
    const [start] = calls(POST, "/start");
    expect(start.body.bots).toMatchObject([
      { kind: "client_bot", client_bot: CHAMPION.key, place: 1 },
    ]);
  });

  it("starts at once when every place has someone", async () => {
    await open(room({ seats: [seat(0, "Ana"), seat(1, "Beto")] }));
    await click("button", "Empezar");
    expect(calls(POST, "/start")[0].body.bots).toEqual([]);
  });

  it("changes what is played for everyone, and remembers it", async () => {
    await open(room());
    await click("radio", "3 v 3");
    expect(calls(PUT, "/options")[0].body).toMatchObject({
      format: "reglamento",
      mode: "strict",
      team_names: ["Los Horneros", "Las Calandrias"],
    });
    await click("button", /Modo Fiesta/);
    await click("button", /^Caos/);
    expect(calls(PUT, "/options").at(-1)!.body.party).toEqual({ intensity: "caos" });
  });

  it("moves someone with two taps, and takes them out", async () => {
    await open(room({ places: 4, seats: [seat(0, "Ana"), seat(1, "Beto")] }));
    await click("button", /Beto/);
    expect(screen.getByRole("status").textContent).toContain("Tocá un lugar para Beto");
    await fireEvent.click(screen.getAllByRole("button", { name: /Libre/ })[0]);
    expect(calls(POST, "/move")[0].body).toEqual({ member: "m1", place: 2 });
    expect(screen.queryByRole("status")).toBeNull();
    await click("button", /Beto/);
    await click("button", "Sacar");
    expect(calls(DELETE, "/members/{member}")[0].params.path.member).toBe("m1");
  });

  it("can't take themselves out, and shuffles the teams", async () => {
    await open(room({ seats: [seat(0, "Ana"), seat(1, "Beto")] }));
    await click("button", /^Ana/);
    expect(screen.queryByRole("button", { name: "Sacar" })).toBeNull();
    await click("button", /^Ana/);
    await click("button", "Sortear equipos");
    expect(calls(POST, "/shuffle")).toHaveLength(1);
  });

  it("fills the free places with a bot, or drawn ones, keeping those of people", async () => {
    await open(room({ places: 4, seats: [seat(0, "Ana"), seat(1, "Beto", { place: 2 })] }));
    await click("button", "Completar con bots");
    const menu = screen.getByRole("dialog");
    await fireEvent.click(within(menu).getAllByRole("button", { name: /Campeón/ })[0]);
    expect(calls(PUT, "/bots")[0].body.bots).toMatchObject([
      { client_bot: teamChampion(4), place: 1 },
      { client_bot: teamChampion(4), place: 3 },
    ]);
    await click("button", "Completar con bots");
    await click("button", "Al azar");
    const drawn = calls(PUT, "/bots")[1].body.bots;
    expect(drawn.map((b: { place: number }) => b.place)).toEqual([1, 3]);
  });

  it("puts one bot in one place", async () => {
    await open(room());
    await click("button", /Libre/);
    const other = ROSTER.find((b) => b.label.es !== CHAMPION.label.es)!;
    await click("button", new RegExp(other.label.es));
    expect(calls(PUT, "/bots")[0].body.bots).toMatchObject([{ client_bot: other.key, place: 1 }]);
  });

  it("copies the link where there is no share sheet", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await open(room());
    await click("button", "Invitar");
    await screen.findByRole("button", { name: "¡Enlace copiado!" });
    expect(writeText).toHaveBeenCalledWith("http://x/truco/local"); // the test's page address
  });

  it("says when the server refuses", async () => {
    await open(room());
    POST.mockResolvedValueOnce({
      error: { detail: "there are free places" },
      response: new Response(null, { status: 400 }),
    });
    await click("button", "Empezar con 1 bot");
    expect((await screen.findByRole("alert")).textContent).toContain("there are free places");
  });
});

describe("the room of another card game", () => {
  const chinchon = (over: Partial<RoomView> = {}) =>
    room({
      game: "chinchon",
      places: 3,
      teams: false,
      seats: [seat(0, "Ana"), seat(1, "Beto")],
      options: { game: "chinchon", players: 3, deck: 40, limit: 101, party: null },
      ...over,
    } as unknown as Partial<RoomView>);

  it("has the same screen, with the game's own options and bots", async () => {
    await open(chinchon());
    await click("radio", "4");
    expect(calls(PUT, "/options")[0].body).toMatchObject({
      game: "chinchon",
      players: 4,
      deck: 40,
      limit: 101,
    });
    await click("button", "Sortear lugares"); // no teams here
    await click("button", /Empezar/);
    expect(calls(POST, "/start")[0].body.bots).toMatchObject([
      { kind: "client_bot", client_bot: "heur-tuned-1", place: 2 },
    ]);
    expect(screen.getByRole("link", { name: "Salir de la sala" }).getAttribute("href")).toBe(
      "/chinchon",
    );
  });

  it("names the bots in it", async () => {
    const bot = (i: number, name: string) =>
      seat(i, "Sombra", { kind: "bot", bot: name, host: false });
    await open(
      chinchon({ seats: [seat(0, "Ana"), bot(1, "level:facil"), bot(2, "heur-tuned-1")] }),
    );
    expect(screen.getByRole("button", { name: /Sombra.*Fácil/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Sombra.*Cortador/ })).toBeTruthy();
  });

  it("tells a guest what they will play", async () => {
    await open(chinchon({ me: 1 }));
    const text = screen.getByTestId("room").textContent;
    expect(text).toContain("3 jugadores");
    expect(text).toContain("40 cartas · A 101");
    expect(text).toContain("Ana empieza la partida");
  });
});

describe("a guest's room", () => {
  const people = [seat(0, "Ana"), seat(1, "Beto")];

  it("lets in whoever opens the link", async () => {
    updateProfile({ name: "Beto" });
    POST.mockImplementation(async (path: string) => {
      if (!path.endsWith("/join")) return ok(now);
      now = room({ me: 1, seats: people });
      return ok({ id: "r1", token: "tb" });
    });
    await open(room({ me: null }), null);
    await waitFor(() => expect(loadRoom("r1")).toBe("tb"));
    expect(calls(POST, "/join")[0].body).toEqual({ name: "Beto", character: "sombra" });
    expect(await screen.findByText("Ana elige los equipos y empieza la partida")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Empezar/ })).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("waits for a name before coming in", async () => {
    updateProfile({ name: "" });
    await open(room({ me: null }), null);
    expect(calls(POST, "/join")).toHaveLength(0);
    updateProfile({ name: "Beto" });
    await waitFor(() => expect(calls(POST, "/join")).toHaveLength(1));
  });

  it("offers the way back in to someone taken out, without going in by itself", async () => {
    GET.mockImplementation(async (path: string, init: { params?: { header?: object } }) => {
      if (path.endsWith("presets")) return ok([]);
      return Object.keys(init.params?.header ?? {}).length
        ? { error: { detail: "gone" }, response: new Response(null, { status: 403 }) }
        : ok(room({ me: null }));
    });
    await open(room());
    expect(await screen.findByRole("button", { name: "Entrar a la sala" })).toBeTruthy();
    expect(calls(POST, "/join")).toHaveLength(0);
  });

  it("hands the page over when the host starts", async () => {
    const onStarted = await open(room({ me: 1, seats: people }));
    now = { id: "r1", game: "truco", version: version++, started: true, seats: [], me: 1 };
    document.dispatchEvent(new Event("visibilitychange"));
    await waitFor(() => expect(onStarted).toHaveBeenCalledWith(now), { timeout: 3000 });
  });
});

describe("enterGame", () => {
  const game = { id: "r1", game: "truco", started: true, me: 3 } as unknown as GameView;

  it("gives the host their seat, the host token and the bots to play", async () => {
    saveRoom("r1", "t");
    GET.mockImplementation(async (path: string) =>
      ok(
        path.endsWith("/started")
          ? { host_token: "h", bots: { 0: { token: "b", name: CHAMPION.key } } }
          : game,
      ),
    );
    await enterGame("r1", "t");
    expect(loadTokens("r1")).toEqual({ 3: "t" });
    expect(loadHost("r1")).toBe("h");
    expect(loadHostedBots("r1")).toEqual({ 0: { token: "b", name: CHAMPION.key } });
  });

  it("leaves a guest nothing of the last game's host", async () => {
    saveRoom("r1", "t");
    GET.mockImplementation(async (path: string) =>
      path.endsWith("/started")
        ? { error: {}, response: new Response(null, { status: 403 }) }
        : ok({ ...game, me: null }),
    );
    await enterGame("r1", "t");
    expect(loadTokens("r1")).toEqual({});
    expect(loadHost("r1")).toBeNull();
  });
});
