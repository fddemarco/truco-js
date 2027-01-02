import { afterEach, describe, expect, it, vi } from "vitest";
import { BeatQueue, isNewer, type Beat } from "./beats";
import { debugReport, setReportView } from "./debugReport";
import { log } from "$lib/log";
import {
  forgetToken,
  GAME_KEEP_MS,
  loadHost,
  loadTokens,
  pruneGames,
  saveHost,
  saveToken,
} from "./storage";
import { nextDeal, type TableView } from "./types";

const view = (over: Partial<TableView> = {}): TableView => ({
  id: "g",
  game: "truco",
  version: 1,
  server_ms: 0,
  started: true,
  seats: [],
  me: 0,
  step: 0,
  ...over,
});

const beat = (kind: string, ms: number): Beat => ({
  id: 0,
  seat: 0,
  kind,
  ms,
  think: 0,
  view: view(),
});

describe("tokens", () => {
  it("remembers each seat's token per game", () => {
    saveToken("g1", 0, "a");
    saveToken("g1", 2, "b");
    expect(loadTokens("g1")).toEqual({ 0: "a", 2: "b" });
    expect(loadTokens("other")).toEqual({});
  });

  it("forgets a freed seat and keeps the host token beside the seats", () => {
    saveToken("g2", 1, "a");
    saveHost("g2", "h");
    forgetToken("g2", 1);
    expect(loadTokens("g2")).toEqual({});
    expect(loadHost("g2")).toBe("h");
  });

  it("reads tokens saved before the host token", () => {
    localStorage.setItem("game:old", JSON.stringify({ 3: "x" }));
    expect(loadTokens("old")).toEqual({ 3: "x" });
  });

  it("prunes games not used for a week", () => {
    localStorage.clear();
    saveToken("recent", 0, "a");
    saveToken("stale", 0, "b");
    localStorage.setItem("game:legacy", JSON.stringify({ 0: "c" }));
    localStorage.setItem("other", "kept");
    const stale = JSON.parse(localStorage.getItem("game:stale")!);
    localStorage.setItem("game:stale", JSON.stringify({ ...stale, at: 1 }));
    expect(pruneGames(Date.now(), GAME_KEEP_MS)).toBe(1);
    expect(loadTokens("stale")).toEqual({});
    expect(loadTokens("recent")).toEqual({ 0: "a" });
    expect(loadTokens("legacy")).toEqual({ 0: "c" }); // its clock starts now
    expect(localStorage.getItem("other")).toBe("kept");
    expect(pruneGames(Date.now() + GAME_KEEP_MS + 1)).toBe(2);
  });
});

describe("nextDeal", () => {
  it("turns the server's deal time into this device's clock", () => {
    expect(nextDeal(view({ deal_at: 50_000 }), 1000)).toEqual({ endsAt: 49_000 });
  });

  it("has nothing to deal during a hand or once the game is over", () => {
    expect(nextDeal(view({ deal_at: null }), 0)).toBeNull();
    expect(nextDeal(view({ deal_at: 50_000, result: { winner: 0 } }), 0)).toBeNull();
  });
});

describe("BeatQueue", () => {
  afterEach(() => vi.useRealTimers());

  it("plays each beat for its own time, then goes idle", () => {
    vi.useFakeTimers();
    const seen: string[] = [];
    const onIdle = vi.fn();
    const queue = new BeatQueue((b: Beat) => seen.push(b.kind), onIdle);
    queue.push([beat("a", 100), beat("b", 200)]);
    expect(seen).toEqual(["a"]);
    vi.advanceTimersByTime(100);
    expect(seen).toEqual(["a", "b"]);
    expect(onIdle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(onIdle).toHaveBeenCalledOnce();
    expect(queue.busy).toBe(false);
  });

  it("drops what's left when stopped", () => {
    vi.useFakeTimers();
    const seen: string[] = [];
    const queue = new BeatQueue(
      (b: Beat) => seen.push(b.kind),
      () => {},
    );
    queue.push([beat("a", 100), beat("b", 100)]);
    queue.stop();
    vi.advanceTimersByTime(300);
    expect(seen).toEqual(["a"]);
    expect(queue.busy).toBe(false);
  });
});

describe("isNewer", () => {
  it("never lets an older response replace a newer one", () => {
    const v = (version: number, id = "g", me = 0) => view({ id, version, me });
    expect(isNewer(null, v(1))).toBe(true);
    expect(isNewer(v(5), v(6))).toBe(true);
    expect(isNewer(v(6), v(5))).toBe(false); // a slow poll answering after an action
    expect(isNewer(v(6), v(6))).toBe(false);
    expect(isNewer(v(6), v(1, "other"))).toBe(true);
    expect(isNewer(v(6), v(6, "g", 2))).toBe(true); // hot-seat: another seat's cards
  });
});

describe("debug reports", () => {
  it("carry the last view drawn of any game and tag the log with it", () => {
    setReportView(view({ id: "e1", game: "escoba" }), 1);
    const report = debugReport();
    expect(report.game_id).toBe("e1");
    expect(report.seat).toBe(1);
    expect(report.view?.game).toBe("escoba");
    expect(log.context).toEqual({ game_id: "e1", seat: 1 });
    setReportView(null);
    expect(debugReport().view).toBeNull();
    expect(log.context).toEqual({});
  });
});

describe("the table kit", () => {
  // Every table game uses this folder, so it knows nothing of any game: only the API client,
  // the app's shell (strings, log, profile, avatars, icons, the shared settings), the page every
  // game's guide is drawn on and the words after a great play ($lib/guide and $lib/cheers, which
  // import no game either), the flags, /dev's panel, its achievements, its MVP's scene ($lib/victory) and itself.
  const ALLOWED = [
    /^\.\//,
    /^svelte$/,
    /^vitest$/,
    /^@testing-library\//,
    /^\$app\//,
    /^\$lib\/(api\/client|i18n\.svelte|log|profile\.svelte|avatar\/(?:avatar|names)|animation|audio\.svelte|cardBack|cards|controls|screen\.svelte|flags|local\/localTable|view|icons|look\/look\.svelte)$/,
    /^\$lib\/guide\/(guide|GuideView\.svelte)$/,
    /^\$lib\/cheers\/(grade|cheer\.svelte|CheerLayer\.svelte)$/,
    /^\$lib\/victory\/(mvp|stage|Finale\.svelte)$/,
    /^\$lib\/achievements\/(award|medal|notices\.svelte)$/,
    /^\$lib\/components\/(Avatar|Hand|PlayingCard|ScreenButton|StatTile|MarkerBadge|Icon|PanelDialog|TimesPanel)\.svelte$/,
    /^\$lib\/settings\/SettingsDialog\.svelte$/,
    /^\$lib\/mascots\/MascotFloor\.svelte$/,
  ];
  const files = import.meta.glob("./*.{ts,svelte}", {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;

  it("imports nothing from a game", () => {
    expect(Object.keys(files).length).toBeGreaterThan(5);
    for (const [file, text] of Object.entries(files)) {
      for (const [, from] of text.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)) {
        expect(
          ALLOWED.some((r) => r.test(from)),
          `${file} imports ${from}`,
        ).toBe(true);
      }
    }
  });
});
