import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView, StepView } from "$lib/api/client";
import { flags, type Flags } from "$lib/flags";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("$lib/api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
  errorMessage: (e: { detail?: string } | undefined) => e?.detail ?? "Request failed",
}));
const botPlays = vi.fn();
vi.mock("$lib/bots/host", () => ({
  HostBots: class {
    has = (seat: number | null) => seat !== null && seat > 0;
    play = (seat: number) => botPlays(seat);
  },
}));
vi.mock("$lib/audio.svelte", () => ({ play: vi.fn(), sfxFor: () => null }));

const { TrucoSession: TableSession, POLL_MS, DEAL_LAG_MS } = await import("./gameSession.svelte");
const { loadTokens, saveHost, saveHostedBots, saveRoom, saveTeam, saveToken } =
  await import("./table/storage");
const { FULL_POLL_MS, POLL_STUCK_MS } = await import("./table/session.svelte");
const { updateProfile } = await import("./profile.svelte");
const { takeNotice } = await import("./table/notice");

function view(over: Partial<GameView> = {}): GameView {
  return {
    id: "g1",
    version: 1,
    server_ms: Date.now(),
    me: 0,
    step: 0,
    steps: [],
    base: null,
    signals: [],
    seats: [],
    actions: [],
    deal_at: null,
    result: null,
    to_act: null,
    ...over,
  } as unknown as GameView;
}

const ok = (data: GameView) => ({ data, response: new Response(null, { status: 200 }) });
const refused = (status: number, detail = "no") => ({
  error: { detail },
  response: new Response(null, { status }),
});

beforeEach(() => {
  localStorage.clear();
  GET.mockReset();
  POST.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("TableSession.show", () => {
  it("drops stale views and merges signals from the same version", () => {
    const game = new TableSession("g1", () => {});
    game.show(view({ version: 5 }));
    game.show(view({ version: 4 }));
    expect(game.view?.version).toBe(5);
    const signals = [{ seat: 3 }] as GameView["signals"];
    game.show(view({ version: 5, signals }));
    expect(game.latest?.signals).toEqual(signals);
  });

  it("replays the moves missed on arrival from `base`", () => {
    const game = new TableSession("g1", () => {});
    const deal: StepView = {
      index: 3,
      seat: null,
      events: [{ kind: "deal", seat: null } as StepView["events"][number]],
      view: view({ version: 2 }),
    };
    game.show(view({ version: 3, step: 3, steps: [deal], base: view({ version: 1 }) }));
    expect(game.busy).toBe(true); // the deal plays as a beat
    expect(game.latest?.version).toBe(3);
  });

  it("starts over when this device switches seats", () => {
    const game = new TableSession("g1", () => {});
    game.show(view({ version: 5, me: 0 }));
    game.show(view({ version: 5, me: 2, step: 9 }));
    expect(game.view?.me).toBe(2);
    expect(game.busy).toBe(false);
  });
});

describe("the MVP's scene", () => {
  const seats = [{ seat: 0, team: 0, character: "rock" }] as unknown as GameView["seats"];
  const playing = { game: "truco", started: true, seats } as Partial<GameView>;
  const over = {
    ...playing,
    stats: [],
    player_stats: [],
    result: { winner: 0 },
  } as unknown as Partial<GameView>;
  const switches = flags as Flags;
  afterEach(() => {
    updateProfile({ victories: true });
    switches.victories = true;
  });

  it("comes as the game ends, and the results wait for it", () => {
    const game = new TableSession("g1", () => {});
    game.show(view({ version: 1, ...playing }));
    expect(game.finale).toBeNull();
    game.show(view({ version: 2, ...over }));
    expect(game.finale?.character).toBe("rock");
    expect(game.busy).toBe(true);
    game.endFinale();
    game.show(view({ version: 3, ...over })); // someone went away: it doesn't come again
    expect([game.finale, game.busy]).toEqual([null, false]);
  });

  it("doesn't come for a game that was over already, nor when switched off by the player or for everyone", () => {
    const late = new TableSession("g1", () => {});
    late.show(view({ version: 2, ...over }));
    expect(late.finale).toBeNull();
    for (const without of ["player", "everyone"]) {
      updateProfile({ victories: without !== "player" });
      switches.victories = without !== "everyone";
      const off = new TableSession("g1", () => {});
      off.show(view({ version: 1, ...playing }));
      off.show(view({ version: 2, ...over }));
      expect([off.finale, off.busy], without).toEqual([null, false]);
    }
  }); // prettier-ignore
});

describe("playing a whole team", () => {
  // Seats 0 and 2 are one person's; the server answers with the table of whoever asks.
  let table: Partial<GameView>;
  const answer = (over: Partial<GameView> = {}) => (table = { ...table, ...over });
  const asked = () => GET.mock.calls.at(-1)![1].params;
  const move = (index: number, me: number): StepView => ({
    index,
    seat: 1,
    events: [{ kind: "truco", seat: 1 } as StepView["events"][number]],
    view: view({ version: index, me, to_act: 1 }),
  });

  async function team(): Promise<InstanceType<typeof TableSession>> {
    saveToken("g1", 0, "a");
    saveToken("g1", 2, "c");
    saveTeam("g1", [0, 2]);
    GET.mockImplementation(async (_, { params }) => {
      const me = params.header["X-Seat-Token"] === "a" ? 0 : 2;
      const since = params.query.since ?? 99;
      const steps = (table.steps ?? []).filter((s) => s.index > since);
      return ok(view({ ...table, me, steps: steps.map((s) => move(s.index, me)) }));
    });
    table = { version: 1, to_act: 0, phase: "playing" };
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    await game.refresh();
    return game;
  }

  it("turns to a mate and stays there, with no curtain", async () => {
    const game = await team();
    game.choose(2);
    expect(game.turning).toBe(true);
    expect(game.display?.actions).toEqual([]); // the last one's moves are not the mate's
    await vi.waitFor(() => expect(game.view?.me).toBe(2));
    await game.refresh(); // nothing moved: still looking at the mate's cards
    expect([game.seat, game.view?.me, game.revealed]).toEqual([2, 2, true]);
  });

  /** The table after a move, once whoever it turns to is in front. */
  async function moved(game: InstanceType<typeof TableSession>, over: Partial<GameView>) {
    answer(over);
    await game.refresh();
    await vi.waitFor(() => expect(game.turning).toBe(false));
    expect([game.view?.version, game.revealed]).toEqual([over.version, true]);
    return game.view?.me;
  }

  it("goes with the turn from the hand that plays, and stays on another that was chosen", async () => {
    const game = await team();
    expect(await moved(game, { version: 2, to_act: 1 })).toBe(0); // a rival's turn
    expect(await moved(game, { version: 3, to_act: 2 })).toBe(2); // from the hand that played
    game.choose(0); // to look at the other one
    await vi.waitFor(() => expect(game.view?.me).toBe(0));
    expect(await moved(game, { version: 4, to_act: 1 })).toBe(0);
    expect(await moved(game, { version: 5, to_act: 2 })).toBe(0); // still looking
    expect(await moved(game, { version: 6, to_act: 0 })).toBe(0); // their turn: it goes with it again
    expect(await moved(game, { version: 7, to_act: 2 })).toBe(2);
  });

  it("stays on the hand in front while a call is answered by another", async () => {
    const game = await team();
    const call = { phase: "answering", to_act: 2 } as const;
    const play = { phase: "playing", to_act: 0 } as const;
    expect(await moved(game, { version: 2, ...call })).toBe(0); // from the hand that plays
    expect(await moved(game, { version: 3, ...play })).toBe(0);
    expect(await moved(game, { version: 4, ...call })).toBe(0);
    game.choose(2); // to answer it
    await vi.waitFor(() => expect(game.view?.me).toBe(2));
    expect(await moved(game, { version: 5, ...play })).toBe(2); // and from another one
  });

  it("sings the calls of whoever is due from any hand, in their name", async () => {
    const game = await team();
    const moves = (...kinds: string[]) => kinds.map((kind) => ({ kind })) as GameView["actions"];
    const answers = GET.getMockImplementation()!;
    GET.mockImplementation(async (path, init) => {
      const { data } = await answers(path, init);
      const actions = data.me === 2 ? moves("play", "fold", "quiero", "truco") : [];
      return ok({ ...data, actions });
    });
    POST.mockImplementation(async () => ok(view({ version: 3, me: 2 })));
    expect(await moved(game, { version: 2, to_act: 2, phase: "answering" })).toBe(0);
    const kinds = () => game.display?.actions.map((a) => a.kind);
    await vi.waitFor(() => expect(kinds()).toEqual(["quiero", "truco"])); // no card, no deck
    answer({ version: 3, to_act: 1 });
    await game.act(game.display!.actions[0]);
    expect(POST.mock.calls.at(-1)![1].params.header).toEqual({ "X-Seat-Token": "c" });
    await vi.waitFor(() => expect(game.view?.version).toBe(3));
    expect([game.seat, game.view?.me, kinds()]).toEqual([0, 0, []]);
  });

  it("shows whoever is in the duel, and lets it be chosen again after the pica-pica", async () => {
    const game = await team();
    const duel = async (version: number, duel: number[] | null, to_act: number) => {
      answer({ version, duel, to_act });
      await game.refresh();
      await vi.waitFor(() => expect(game.turning).toBe(false));
      return game.view?.me;
    };
    expect(await duel(2, [1, 2], 1)).toBe(2); // the rival opens it
    game.choose(0); // it can't be left
    await vi.waitFor(() => expect([game.seat, game.view?.me]).toEqual([2, 2]));
    expect(await duel(3, [3, 0], 3)).toBe(0);
    expect(await duel(4, null, 3)).toBe(0);
    game.choose(2); // a full table: theirs to choose again
    await vi.waitFor(() => expect(game.view?.me).toBe(2));
    expect(await duel(5, null, 0)).toBe(2);
  });

  it("arrives at the hand that is in the duel, with no other shown before", async () => {
    await team();
    answer({ version: 2, duel: [1, 2], to_act: 1 });
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    const seen: unknown[] = [];
    const show = game.show.bind(game);
    game.show = (next) => (show(next), void seen.push(game.view?.me));
    await game.refresh();
    await vi.waitFor(() => expect(game.view?.me).toBe(2));
    expect(seen).toEqual([undefined, 2]);
  });

  it.each([
    ["a duel", { duel: [1, 2], to_act: 1, phase: "playing" as const }, 0, 2],
    ["a full table a rival opens", { to_act: 1, phase: "playing" as const }, 0, 2],
    ["a full table while looking at another hand", { to_act: 1, phase: "playing" as const }, 2, 2],
  ])(
    "sees the deal of %s from its hand, never from another first",
    async (_, dealt, look, hand) => {
      const seats = [0, 1, 2, 3].map((seat) => ({
        seat,
        played: [],
      })) as unknown as GameView["seats"];
      const game = await team();
      if (look) game.choose(look);
      await vi.waitFor(() => expect(game.view?.me).toBe(look));
      const deal = (me: number): StepView => ({
        index: 1,
        seat: null,
        events: [{ kind: "deal" } as StepView["events"][number]],
        view: view({ version: 2, step: 1, me, seats, ...dealt }),
      });
      GET.mockImplementation(async (_, { params }) => {
        const me = params.header["X-Seat-Token"] === "a" ? 0 : 2;
        const since = params.query.since ?? 99;
        const steps = [move(0, me), deal(me)].filter((s) => s.index > since);
        return ok(view({ version: 2, step: 1, me, seats, ...dealt, steps }));
      });
      const landed: unknown[] = [];
      const land = game["land"].bind(game);
      game["land"] = (b) => (land(b), void landed.push(game.view?.me));
      await game.refresh();
      if (!look) expect([game.view?.version, game.turning]).toEqual([1, true]); // the last table waits
      await vi.waitFor(() => expect(game.view?.version).toBe(2));
      expect([landed, game.beat?.kind]).toEqual([[hand], "deal"]);
      game["queue"].stop();
    },
  );

  it("changes hands between duels only once the last move has played out", async () => {
    const game = await team();
    const duel = (index: number) => (index < 2 ? [0, 1] : [2, 3]);
    answer({
      version: 3,
      step: 3,
      to_act: 2,
      duel: [2, 3],
      steps: [1, 2, 3].map((i) => move(i, 0)),
    });
    const steps = [1, 2, 3].map((i) => {
      const step = move(i, 0);
      const events = i === 2 ? [step.events[0], step.events[0]] : step.events;
      return { ...step, events, view: { ...step.view, duel: duel(i) } };
    });
    vi.useFakeTimers();
    game.show(view({ ...table, me: 0, steps }));
    const beatAt = () => [game.view?.version, game.seat];
    expect(beatAt()).toEqual([1, 0]);
    await vi.advanceTimersByTimeAsync(game.beat!.ms);
    expect(beatAt()).toEqual([2, 0]); // the duel's last move, with two beats
    await vi.advanceTimersByTimeAsync(game.beat!.ms);
    expect(beatAt()).toEqual([2, 0]);
    await vi.advanceTimersByTimeAsync(game.beat!.ms);
    expect(game.seat).toBe(2); // the next step starts: the other hand
    expect(game.view?.me).toBe(2);
    game["queue"].stop();
  });

  it("drops the table asked for before turning", async () => {
    const game = await team();
    game.choose(2);
    game.show(view({ version: 9, me: 0 }));
    expect(game.latest?.version).toBe(1);
    await vi.waitFor(() => expect(game.view?.me).toBe(2));
  });

  it("goes on with the moves still playing, in the mate's eyes", async () => {
    const game = await team();
    answer({ version: 3, step: 3, to_act: 1, steps: [1, 2, 3].map((i) => move(i, 0)) });
    game.show(view({ ...table, me: 0 }));
    expect(game.busy).toBe(true);
    game["land"](game.beat!); // the first of the three is on the table
    game.choose(2);
    expect(asked().query.since).toBe(0); // that one again, and the ones after it
    await vi.waitFor(() => expect(game.view?.me).toBe(2));
    expect([game.view?.version, game.busy]).toEqual([2, true]); // the next one lands, the last waits
    game["queue"].stop();
  });

  // Truco no longer seats two people on one device, but a match saved before that has them.
  it("still draws the curtain for someone else on this device", async () => {
    const game = await team();
    saveToken("g1", 1, "b");
    game.tokens = loadTokens("g1");
    answer({ version: 2, to_act: 1 });
    await game.refresh();
    expect([game.seat, game.revealed]).toEqual([1, false]);
  });
});

describe("this browser's bots", () => {
  it("ask again whether to wait when a duel gives way to the next", async () => {
    saveToken("g1", 0, "t");
    saveHostedBots("g1", { 1: { token: "b", name: "x" } });
    const game = new TableSession("g1", () => {});
    const held: unknown[] = [];
    game.holds = ({ duel }) => {
      held.push(duel);
      return !!duel?.includes(0); // the rival alone against the player has something to show
    };
    botPlays.mockResolvedValueOnce(4).mockResolvedValue(3);
    GET.mockResolvedValue(ok(view({ version: 2, duel: [3, 0], to_act: 3 })));
    game.show(view({ duel: [1, 4], to_act: 1 }));
    await vi.waitFor(() => expect(held).toContainEqual([3, 0]));
    expect(botPlays.mock.calls).toEqual([[1], [4]]);
  });
});

describe("who watches the table", () => {
  it("hears of a turn before the bot takes it, and doesn't hold it", async () => {
    saveToken("g1", 0, "t");
    saveHostedBots("g1", { 1: { token: "b", name: "x" } });
    const game = new TableSession("g1", () => {});
    const plays = botPlays.mock.calls.length;
    const before: number[] = []; // the bot's moves at each news: its own brings another
    game.watches = () => before.push(botPlays.mock.calls.length);
    botPlays.mockResolvedValueOnce(0);
    GET.mockResolvedValue(ok(view({ version: 2, to_act: 0 })));
    game.show(view({ to_act: 1 }));
    expect(before).toEqual([plays]);
    await vi.waitFor(() => expect(before).toEqual([plays, plays + 1]));
  });
});

describe("TableSession transport", () => {
  it("polls every POLL_MS, and not while hidden", async () => {
    vi.useFakeTimers();
    GET.mockResolvedValue(ok(view()));
    const game = new TableSession("g1", () => {});
    const stop = game.start();
    await vi.advanceTimersByTimeAsync(POLL_MS * 3);
    expect(GET).toHaveBeenCalledTimes(4); // on start, then each POLL_MS
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    await vi.advanceTimersByTimeAsync(POLL_MS * 3);
    expect(GET).toHaveBeenCalledTimes(4);
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    stop();
  });

  it("counts the next poll from the server's last answer, a move's included", async () => {
    vi.useFakeTimers();
    saveToken("g1", 0, "t");
    GET.mockResolvedValue(ok(view()));
    POST.mockResolvedValue(ok(view({ version: 2 })));
    const game = new TableSession("g1", () => {});
    const stop = game.start();
    await vi.advanceTimersByTimeAsync(POLL_MS - 100);
    await game.act({ kind: "quiero" } as Parameters<typeof game.act>[0]);
    await vi.advanceTimersByTimeAsync(POLL_MS - 100);
    expect(GET).toHaveBeenCalledTimes(1); // the move's answer was the table: no poll yet
    await vi.advanceTimersByTimeAsync(100);
    expect(GET).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(POLL_MS * 3);
    expect(GET).toHaveBeenCalledTimes(2);
  });

  it("sends one poll at a time, unless the last one seems lost", async () => {
    vi.useFakeTimers();
    let answer: (v: unknown) => void = () => {};
    GET.mockImplementation(() => new Promise((r) => (answer = r)));
    const game = new TableSession("g1", () => {});
    const stop = game.start(); // the first look at the table goes out at once
    await vi.advanceTimersByTimeAsync(POLL_MS * 2); // a slow answer: no polls pile up
    expect(GET).toHaveBeenCalledTimes(1);
    answer(ok(view()));
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(GET).toHaveBeenCalledTimes(2); // answered: polling goes on
    await vi.advanceTimersByTimeAsync(POLL_STUCK_MS + POLL_MS);
    expect(GET).toHaveBeenCalledTimes(3); // that one never came back: try again
    stop();
  });

  it("asks for the deal as soon as the table's wait is over, not at the next poll", async () => {
    vi.useFakeTimers();
    const dealAt = Date.now() + POLL_MS * 2 + 300; // between two polls
    GET.mockResolvedValue(ok(view({ deal_at: dealAt })));
    const game = new TableSession("g1", () => {});
    const stop = game.start();
    await vi.advanceTimersByTimeAsync(0);
    GET.mockClear(); // the polls see the same table, still waiting
    await vi.advanceTimersByTimeAsync(POLL_MS * 2 + 300 + DEAL_LAG_MS);
    // two polls, then the deal right on time rather than at the third
    expect(GET).toHaveBeenCalledTimes(3);
    stop();
  });

  it("sends the seat token as a header, never in the URL", async () => {
    saveToken("g1", 2, "secret");
    GET.mockResolvedValue(ok(view()));
    const game = new TableSession("g1", () => {});
    game.seat = 2;
    await game.refresh();
    const [, options] = GET.mock.calls[0];
    expect(options.params.header).toEqual({ "X-Seat-Token": "secret" });
    expect(JSON.stringify(options.params.query)).not.toContain("secret");
  });
});

describe("conditional polls", () => {
  const tagged = (data: GameView, etag: string) => ({
    data,
    response: new Response(null, { status: 200, headers: { ETag: etag } }),
  });
  const notModified = () => ({ error: "", response: new Response(null, { status: 304 }) });
  const sentTag = (call: number) => GET.mock.calls[call][1].params.header["If-None-Match"];

  it("send the last full poll's tag, and keep the table on a 304", async () => {
    vi.useFakeTimers();
    GET.mockResolvedValueOnce(tagged(view({ version: 3 }), 'W/"7-a"'));
    const game = new TableSession("g1", () => {});
    await game.refresh();
    expect(sentTag(0)).toBeUndefined();
    GET.mockResolvedValueOnce(notModified());
    await game.refresh();
    expect(sentTag(1)).toBe('W/"7-a"');
    expect(game.latest?.version).toBe(3);
    expect(game.error).toBeNull();
  });

  it("stay a full poll every few seconds, so the seat is seen", async () => {
    vi.useFakeTimers();
    GET.mockResolvedValue(tagged(view(), 'W/"7-a"'));
    const game = new TableSession("g1", () => {});
    await game.refresh();
    vi.advanceTimersByTime(FULL_POLL_MS);
    await game.refresh();
    expect(sentTag(1)).toBeUndefined();
  });

  it("are full often enough at an idle table for the seat to stay online", async () => {
    vi.useFakeTimers();
    const full: number[] = [];
    GET.mockImplementation(async (_path, init) => {
      if (init.params.header["If-None-Match"]) return notModified();
      full.push(Date.now());
      return tagged(view(), 'W/"7-a"');
    });
    const stop = new TableSession("g1", () => {}).start();
    await vi.advanceTimersByTimeAsync(60_000);
    stop();
    const gaps = full.slice(1).map((at, i) => at - full[i]);
    expect(gaps.length).toBeGreaterThan(8);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(6500); // ONLINE_MS, on the server, is 20 s
  });

  it("never go to the browser's own table", async () => {
    GET.mockResolvedValue(tagged(view(), 'W/"7-a"'));
    const game = new TableSession("local.abc", () => {});
    await game.refresh();
    await game.refresh();
    expect(sentTag(1)).toBeUndefined();
  });
});

describe("a lobby whose seats didn't fill", () => {
  it("sends everyone home with a note once its deadline passes", async () => {
    sessionStorage.clear();
    const gone = vi.fn();
    const game = new TableSession("g1", gone);
    GET.mockResolvedValueOnce(ok(view({ started: false, lobby_until: Date.now() - 1 })));
    await game.refresh();
    GET.mockResolvedValue(refused(404, "Game not found"));
    await game.refresh();
    expect(gone).toHaveBeenCalledTimes(1);
    expect(takeNotice()).toBe("lobby_expired");
  });

  it("isn't blamed when a game is simply gone", async () => {
    sessionStorage.clear();
    GET.mockResolvedValue(refused(404, "Game not found"));
    await new TableSession("g1", () => {}).refresh();
    expect(takeNotice()).toBe("game_gone");
  });
});

describe("TableSession errors", () => {
  const quiero = {
    kind: "quiero",
    card: null,
    number: null,
    signal: null,
  } as const;

  it("catches up, without a word, when a move came too late", async () => {
    saveToken("g1", 0, "t");
    POST.mockResolvedValue(refused(400, "Action(...) is not legal for seat 0 now"));
    GET.mockResolvedValue(ok(view({ version: 2 })));
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    await game.act(quiero);
    expect(game.error).toBeNull();
    expect(game.latest?.version).toBe(2);
  });

  it("says nothing of a timed signal that came after the hand", async () => {
    saveToken("g1", 0, "t");
    POST.mockResolvedValue(refused(400, "no hand in progress"));
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    await game.signal("signal_12", "nose", 400);
    expect(game.error).toBeNull();
    game.show(view({ phase: null })); // known to be over, though the screen may not have got there
    POST.mockClear();
    await game.signal("signal_12", "nose", 400);
    expect(POST).not.toHaveBeenCalled();
  });

  it("shows what went wrong until a request goes through", async () => {
    saveToken("g1", 0, "t");
    POST.mockResolvedValue(refused(500, "the engine broke"));
    GET.mockResolvedValue(refused(500, "the engine broke"));
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    await game.act(quiero);
    expect(game.error).toBe("the engine broke");
    GET.mockResolvedValue(ok(view()));
    await game.refresh();
    expect(game.error).toBeNull();
  });

  it("forgets a seat the host freed and watches instead", async () => {
    saveToken("g1", 1, "dead");
    GET.mockResolvedValueOnce(refused(403)).mockResolvedValue(ok(view({ me: null })));
    const game = new TableSession("g1", () => {});
    game.seat = 1;
    await game.refresh();
    expect(loadTokens("g1")).toEqual({});
    expect(game.seat).toBeNull();
    expect(game.error).not.toBeNull();
    expect(GET.mock.calls[1][1].params.header).toEqual({});
  });

  it("goes home once when the game is gone", async () => {
    GET.mockResolvedValue(refused(404));
    const gone = vi.fn();
    const game = new TableSession("g1", gone);
    await game.refresh();
    await game.refresh();
    expect(gone).toHaveBeenCalledTimes(1);
  });

  it("says the server is unreachable until it answers again", async () => {
    GET.mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValue(ok(view()));
    const game = new TableSession("g1", () => {});
    await game.refresh();
    expect(game.offline).toBe(true);
    await game.refresh();
    expect(game.offline).toBe(false);
  });

  it("measures the polls' ping with the server's share, online games only", async () => {
    const timed = () => ({
      data: view(),
      response: new Response(null, { status: 200, headers: { "Server-Timing": "app;dur=40" } }),
    });
    GET.mockImplementation(() => Promise.resolve(timed()));
    const game = new TableSession("g1", () => {});
    expect(game.ping).toBeNull();
    await game.refresh();
    expect(game.ping?.server).toBe(40);
    expect(game.ping?.total).toBeGreaterThanOrEqual(0);

    const offline = new TableSession("local.abc", () => {});
    await offline.refresh();
    expect(offline.ping).toBeNull(); // never leaves the browser: nothing to measure
  });
});

describe("ending a game", () => {
  const people = [0, 1].map((seat) => ({ seat, kind: "human", joined: true, online: true }));
  const running = (over: Partial<GameView> = {}) =>
    view({ started: true, seats: people as unknown as GameView["seats"], ...over });
  const paths = () => POST.mock.calls.map((c) => c[0]);

  it("tells the table this player left when the page closes or they go elsewhere", async () => {
    saveToken("g1", 0, "a");
    GET.mockResolvedValue(ok(running()));
    POST.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    const game = new TableSession("g1", () => {});
    const stop = game.start();
    await vi.waitFor(() => expect(game.latest).not.toBeNull());
    window.dispatchEvent(new Event("pagehide"));
    expect(paths()).toEqual(["/api/games/{game_id}/leave"]);
    expect(POST.mock.calls[0][1]).toMatchObject({
      params: { header: { "X-Seat-Token": "a" } },
      keepalive: true,
    });
    stop();
    expect(POST).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event("pagehide"));
    expect(POST).toHaveBeenCalledTimes(2); // disconnected
  });

  it("says nothing when nobody waits: over, not started, or only bots left", () => {
    saveToken("g1", 0, "a");
    const bots = [people[0], { ...people[1], kind: "bot" }] as unknown as GameView["seats"];
    for (const over of [
      { started: false },
      { result: { kind: "on_points", winner: 0 } as GameView["result"] },
      { ended: { reason: "host", seat: null, winners: [] } as GameView["ended"] },
      { seats: bots },
    ]) {
      GET.mockReturnValue(new Promise(() => {}));
      const game = new TableSession("g1", () => {});
      const stop = game.start();
      game.show(running(over));
      stop();
    }
    expect(POST).not.toHaveBeenCalled();
  });

  it("sends the tokens of the other seats played on this device", async () => {
    saveToken("g1", 0, "a");
    saveToken("g1", 1, "b");
    GET.mockResolvedValue(ok(running()));
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    await game.refresh();
    expect(GET.mock.calls[0][1].params.header).toEqual({
      "X-Seat-Token": "a",
      "X-Other-Seats": "b",
    });
  });

  it("forfeits with the seat's token, ends with the host's, and shows the table after", async () => {
    saveToken("g1", 0, "a");
    saveHost("g1", "h");
    const game = new TableSession("g1", () => {});
    game.seat = 0;
    const over = { reason: "forfeit", seat: 0, winners: [1] } as GameView["ended"];
    GET.mockResolvedValue(ok(running({ version: 2, ended: over })));
    POST.mockResolvedValue(ok(running()));
    await game.forfeit();
    expect(game.view?.ended).toEqual(over);
    await game.end();
    expect(POST.mock.calls.map((c) => c[1].params.header)).toEqual([
      { "X-Seat-Token": "a" },
      { "X-Host-Token": "h" },
    ]);
    POST.mockResolvedValue(refused(400, "the game is over"));
    await game.end();
    expect(game.error).toBe("the game is over");
  });
});

describe("a game made in a room", () => {
  const room = { ...view({ version: 9 }), room: true } as unknown as GameView;

  it("switches to the room at once, but leaves the end of a game on screen", () => {
    const game = new TableSession("g1", () => {});
    const turned = (game.onTurned = vi.fn());
    game.show(view({ started: true, result: { kind: "normal", winner: 0 } as never }));
    game.show(room);
    expect(turned).not.toHaveBeenCalled();
    expect(game.roomOpen).toBe(true);
    game.show(view({ version: 10, started: true })); // someone started another
    expect(game.roomOpen).toBe(false);
    game.show(room);
    expect(turned).toHaveBeenCalledWith(room);
  });

  it("goes back to its room with this browser's own token", async () => {
    const game = new TableSession("g1", () => {});
    const turned = (game.onTurned = vi.fn());
    await game.again(); // not made in a room
    expect(POST).not.toHaveBeenCalled();
    saveRoom("g1", "mine");
    POST.mockResolvedValueOnce(ok(room));
    await game.again();
    expect(POST.mock.calls[0][1].params.header).toEqual({ "X-Seat-Token": "mine" });
    expect(turned).toHaveBeenCalledWith(room);
    POST.mockResolvedValueOnce(refused(409, "the game is not over"));
    await game.again();
    expect(game.error).toBe("the game is not over");
  });
});
