import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import burako from "$lib/burako/cheers";
import { byGame } from "$lib/byGame";
import canasta from "$lib/canasta/cheers";
import generala from "$lib/generala/cheers";
import palabras from "$lib/palabras/cheers";
import { profile, updateProfile } from "$lib/profile.svelte";
import poker from "$lib/poker/cheers";
import type { Beat } from "$lib/table/beats";
import CheersSettings from "$lib/components/CheersSettings.svelte";
import truco from "$lib/truco/cheers";
import { drawing, read, sparks } from "./burst";
import { cheers } from "./cheer.svelte";
import CheerLayer from "./CheerLayer.svelte";
import { cheerFor, type GameCheers } from "./grade";
import { byPercentile, PERCENTILES, type ScoreTable } from "./percentile";
import { pick, REST_MS, showMs, WORDS, type Level, type Score } from "./words";

const played = vi.hoisted(() => [] as string[]);
vi.mock("$lib/audio.svelte", () => ({ playFile: (file: string) => played.push(file) }));

const LEVELS = [1, 2, 3] as const;
const teams = [0, 1, 0, 1].map((team, seat) => ({ seat, team }));
const single = [0, 1].map((seat) => ({ seat }));
const svgOf = (word: string) => readFileSync(`static/cheers/${word.toLowerCase()}.svg`, "utf8");
let ids = 0;
/** A move as a game's table plays it, with only what the words read. */
const beat = (over: object, view: object = { seats: single }) =>
  ({ id: ++ids, seat: 0, kind: "x", ms: 1000, think: 0, events: [], view, ...over }) as never;

beforeEach(() => {
  vi.useFakeTimers();
  played.length = 0;
  cheers.clear();
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async (url) => new Response(readFileSync(`static${url}`, "utf8")),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  updateProfile({ cheers: true });
});

describe("the words", () => {
  it("gives any word of the level, at random", () => {
    for (const level of LEVELS) {
      expect(WORDS[level].map((_, i) => pick(level, i / WORDS[level].length))).toEqual([
        ...WORDS[level],
      ]);
    }
  });

  it("has a drawing, in parts that move, and a recording of every word", () => {
    for (const word of Object.values(WORDS).flat()) {
      const { svg, ratio, paper } = read(word, svgOf(word));
      expect(ratio, word).toBeGreaterThan(1);
      const art = new DOMParser().parseFromString(svg, "image/svg+xml");
      expect(art.querySelector(`.paper > #${paper}`), word).not.toBeNull();
      expect(art.querySelectorAll(".letter").length, word).toBeGreaterThan(2);
      expect(art.querySelector(".flame animate"), word).not.toBeNull();
      expect(art.querySelector("script, image, style, foreignObject"), word).toBeNull();
      expect(existsSync(`static/audio/cheers/${word.toLowerCase()}.ogg`), word).toBe(true);
    }
  });

  it("fetches a drawing once, and again if it couldn't", async () => {
    const answer = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("offline"));
    expect(await drawing("Hot")).toBeNull();
    answer.mockImplementation(async () => new Response(svgOf("Hot")));
    const hot = await drawing("Hot");
    expect(hot?.paper).toBe("paper-hot");
    expect(await drawing("Hot")).toBe(hot);
    expect(answer).toHaveBeenCalledTimes(2);
  });

  it("stays long enough to be read however fast the table goes", () => {
    for (const level of LEVELS) expect(showMs(level, 0.1)).toBeGreaterThan(1500);
    expect(showMs(3, 1)).toBeGreaterThan(showMs(1, 1));
  });

  it("says the word it shows", () => {
    cheers.shout(3, 0);
    expect(WORDS[3]).toContain(cheers.shown?.word);
    expect(played).toEqual([`/audio/cheers/${cheers.shown?.word.toLowerCase()}.ogg`]);
  });

  it("rests after one, unless a better play comes", () => {
    const shout = (level: Level, at: number) => {
      const before = cheers.shown?.key;
      cheers.shout(level, at);
      return cheers.shown?.key !== before;
    };
    expect(shout(1, 0)).toBe(true);
    expect(shout(1, REST_MS - 1)).toBe(false);
    expect(shout(2, REST_MS - 1)).toBe(true);
    expect(shout(1, REST_MS + 1)).toBe(false);
    expect(shout(1, 2 * REST_MS)).toBe(true);
  });

  it("throws more with each level", () => {
    expect(sparks(1, 1).length).toBeLessThan(sparks(3, 1).length);
    expect(sparks(2, 1)).not.toEqual(sparks(2, 2));
  });
});

describe("percentiles", () => {
  // One table per game, or one per kind of play.
  const TABLES = Object.entries(
    byGame(
      import.meta.glob<ScoreTable | Record<string, ScoreTable>>("../*/scores.json", {
        eager: true,
        import: "default",
      }),
    ),
  ).flatMap(([id, t]): [string, string, ScoreTable][] =>
    "percentiles" in t
      ? [[id, "", t as ScoreTable]]
      : Object.entries(t).map(([kind, table]) => [id, kind, table]),
  );
  const GAMES = byGame(
    import.meta.glob<GameCheers>("../*/cheers.ts", { eager: true, import: "default" }),
  );

  it("grades by the percentile of the points", () => {
    const table = { plays: 100, percentiles: [[10, 85], [20, 90], [30, 95.5], [40, 99]] }; // prettier-ignore
    const levels = [5, 10, 20, 29, 30, 40, 400].map((n) => byPercentile(n, table));
    expect(levels).toEqual([0, 0, 1, 1, 2, 3, 3]);
  });

  it.each(TABLES)("%s's table %s goes up and reaches the three levels", (id, _, t) => {
    expect(GAMES[id]).toBeDefined();
    expect(t.plays).toBeGreaterThan(1000);
    const up = (column: number) => t.percentiles.map((row) => row[column]);
    for (const column of [0, 1]) {
      expect(up(column)).toEqual(up(column).toSorted((a, b) => a - b));
    }
    const levels = new Set(t.percentiles.map(([points]) => byPercentile(points, t)));
    expect([...levels].filter(Boolean)).toEqual([1, 2, 3]);
    expect(t.percentiles.at(-1)![1]).toBeGreaterThanOrEqual(PERCENTILES[3]);
  });
});

describe("each game scores its moves", () => {
  const level = (game: GameCheers<any>, b: never, mySeats = [0]): Score =>
    cheerFor(game, b, mySeats)?.level ?? 0;

  /** The end of a mano of truco: a table of `players`, all in pairs of rivals. */
  const mano = (points: number[], hand_kind = "redonda", players = 4) =>
    beat(
      { event: { kind: "fin_mano", points } },
      {
        hand_kind,
        seats: Array.from({ length: players }, (_, seat) => ({ seat, team: seat % 2 })),
      },
    );

  it("truco: what the team wins a mano by, a partner's too, never a rival's", () => {
    expect([1, 3, 4, 5, 6].map((n) => level(truco, mano([n, 0])))).toEqual([0, 0, 1, 2, 3]);
    expect(level(truco, mano([6, 0]), [2])).toBe(3);
    expect(level(truco, mano([6, 0]), [1])).toBe(0);
    expect(level(truco, mano([0, 6]), [1])).toBe(3);
    expect(level(truco, mano([6, 0]), [])).toBe(0);
    // Only the difference counts: the rivals' points take from it.
    expect(level(truco, mano([6, 2]))).toBe(1);
    expect(level(truco, mano([6, 5]))).toBe(0);
    expect(level(truco, mano([4, 6]))).toBe(0);
    const envido = beat({ event: { kind: "envido_resuelto", points: [6, 0] } }, { seats: teams });
    expect(level(truco, envido)).toBe(0); // it counts when the mano ends
  });

  it("truco: a pica-pica takes more the more duelos it adds up", () => {
    const first = (players: number) =>
      Array.from({ length: 12 }, (_, n) => n).find((n) =>
        level(truco, mano([n, 0], "pica_pica", players)),
      );
    expect([2, 4, 6].map(first)).toEqual([3, 5, 6]);
  });

  it("generala: the points written, once the dice have landed", () => {
    const box = (points: number, seat = 0) =>
      beat({ events: [{ kind: "anotar", seat, points: [points] }] });
    expect([0, 25, 40, 45, 100].map((n) => level(generala, box(n)))).toEqual([0, 0, 1, 2, 3]);
    expect(level(generala, box(100, 1))).toBe(0);
    const servida = beat({ kind: "tirar", think: 200, events: [{ kind: "servida", seat: 0 }] });
    expect(cheerFor(generala, servida, [0])).toEqual({ level: 3, after: 640 });
  });

  it("Letrero: the points of a play", () => {
    const play = (points: number) =>
      beat({ events: [{ kind: "jugar", seat: 0, points: [points] }] });
    expect([12, 38, 60, 90].map((n) => level(palabras, play(n)))).toEqual([0, 1, 2, 3]);
    expect(level(palabras, beat({ events: [{ kind: "cambiar", seat: 0 }] }))).toBe(0);
  });

  it("burako and canasta: what goes down and the bonuses it earns", () => {
    const four = [8, 9, 10, 11].map((number) => ({ number, suit: "rojo" }));
    const down = { kind: "bajar", seat: 0, cards: four };
    expect(level(burako, beat({ events: [down] }))).toBe(0);
    const made = (e: object) => beat({ events: [down, { kind: "canasta", seat: 0, ...e }] });
    expect(level(burako, made({ pure: false }))).toBe(1);
    expect(level(burako, made({ pure: true }))).toBe(2);
    const closed = [down, { kind: "canasta", seat: 0, pure: true }, { kind: "cerrar", seat: 0 }];
    expect(level(burako, beat({ events: closed }))).toBe(3);
    expect(level(canasta, beat({ events: [down] }))).toBe(0);
    expect(level(canasta, made({ clean: false }))).toBe(1);
    expect(level(canasta, made({ clean: true }))).toBe(3);
  });

  it("poker: the part of the table's chips in the pozo", () => {
    const pozo = (amount: number) =>
      beat({ events: [{ kind: "pozo", seat: 0, amount }] }, { seats: single, stack: 1000 });
    expect([100, 600, 1000, 2000].map((n) => level(poker, pozo(n)))).toEqual([0, 1, 2, 3]);
  });
});

describe("over the table", () => {
  const game: GameCheers<any> = {
    level: ({ kind }, ours) => (ours(0) ? (Number(kind) as Score) : 0),
  };
  const props = (kind: string, over: object = {}) => ({
    cheers: game,
    beat: beat({ kind }) as Beat,
    thinking: false,
    mySeats: [0],
    ...over,
  });

  it("shows nothing for a move of level 0", async () => {
    render(CheerLayer, props("0"));
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.queryByTestId("cheer")).toBeNull();
    expect(played).toEqual([]);
  });

  it("waits for the move to be on the table, shows its word once and takes it away", async () => {
    const p = props("2", { thinking: true });
    const { rerender } = render(CheerLayer, p);
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.queryByTestId("cheer")).toBeNull();
    await rerender({ ...p, thinking: false });
    await vi.advanceTimersByTimeAsync(10);
    const shown = screen.getByTestId("cheer");
    expect(WORDS[2]).toContain(shown.dataset.word);
    expect(shown.getAttribute("aria-hidden")).toBe("true");
    await rerender({ ...p, mySeats: [0, 1] });
    await vi.advanceTimersByTimeAsync(5000);
    expect(screen.queryByTestId("cheer")).toBeNull();
    expect(played).toHaveLength(1);
  });

  it("is switched off and on in the settings, the word on the table too", async () => {
    render(CheersSettings);
    const box = screen.getByRole<HTMLInputElement>("switch", { name: /gran jugada/ });
    expect(box.checked).toBe(true);
    const { rerender } = render(CheerLayer, props("1"));
    await vi.advanceTimersByTimeAsync(10);
    expect(screen.getByTestId("cheer")).toBeTruthy();
    await fireEvent.click(box);
    expect(profile.cheers).toBe(false);
    expect(screen.queryByTestId("cheer")).toBeNull();
    await rerender(props("3"));
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.queryByTestId("cheer")).toBeNull();
    expect(played).toHaveLength(1);
    await fireEvent.click(box); // the play it missed stays missed
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.queryByTestId("cheer")).toBeNull();
    await rerender(props("3"));
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.getByTestId("cheer")).toBeTruthy();
  });

  it("goes with the table", async () => {
    const { unmount } = render(CheerLayer, props("3"));
    await vi.advanceTimersByTimeAsync(10);
    expect(cheers.shown).not.toBeNull();
    unmount();
    expect(cheers.shown).toBeNull();
  });
});
