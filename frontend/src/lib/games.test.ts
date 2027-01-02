import { describe, expect, it } from "vitest";
import { ENTRIES, GAMES, GROUPS, gamesIn, isPlayPath, offered, tileCards } from "./games";
import { isMessageKey } from "./i18n.svelte";
import { es } from "./messages/es";
import { SETUPS } from "./setup/games";
import { TABLES } from "./tables";

describe("isPlayPath", () => {
  it("knows a table and a one-player game from the pages around them", () => {
    expect(isPlayPath("/play/abc")).toBe(true);
    expect(isPlayPath("/mahjong/play")).toBe(true);
    for (const path of ["/", "/play", "/mahjong", "/mahjong/rules", "/truco/play", "/truco/local"])
      expect(isPlayPath(path)).toBe(false);
  });
});

describe("the games catalogue", () => {
  it("shows truco first, and each game at its own address", () => {
    expect(GAMES[0].id).toBe("truco");
    for (const game of GAMES) expect(game.href).toBe(`/${game.id}`);
  });

  it("puts every game in a group the hub shows", () => {
    const shown = GROUPS.flatMap((g) => gamesIn(g.id));
    expect(shown).toHaveLength(GAMES.length);
  });

  it("gives every game a sensible table size and art on its tile", () => {
    for (const game of GAMES) {
      const [min, max] = game.players;
      expect(min).toBeGreaterThanOrEqual(game.group === "solitaires" ? 1 : 2);
      expect(max).toBeGreaterThanOrEqual(min);
      expect(tileCards(game).length).toBeGreaterThan(0);
      expect(tileCards(game).every((src) => /\.(webp|svg)$/.test(src))).toBe(true);
    }
  });
});

describe("the games of the app for phones", () => {
  it("are the ones it has, and the ones it announces, which don't open yet", () => {
    const shown = offered(ENTRIES, false, { truco: "ready", escoba: "soon" });
    expect(shown.filter((g) => !g.soon).map((g) => g.id)).toEqual(["truco"]);
    expect(shown.filter((g) => g.soon).map((g) => g.id)).toEqual(["escoba"]);
  });

  it("are never a deprecated one, nor are the site's", () => {
    const states = { truco: "ready", escoba: "deprecated" } as const;
    expect(offered(ENTRIES, false, states).map((g) => g.id)).toEqual(["truco"]);
    const every = offered(ENTRIES, true, states).map((g) => g.id);
    expect(every).toHaveLength(ENTRIES.length - 1);
    expect(every).not.toContain("escoba");
  });
});

// A game registers itself with files of its own: what is missing is named here
// (docs/adding-a-game.md).
const files = Object.keys(import.meta.glob(["./*/*.ts", "../routes/*/**/+page.svelte"]));
const has = (path: string) => files.includes(path);

describe.each(GAMES.map((g) => [g.id, g] as const))("the files of %s", (id, game) => {
  const solo = game.group === "solitaires";

  it("are all there", () => {
    const own = ["entry", "messages", "label"];
    // Truco's guide is its tutorial's, and its setup has tests of its own.
    if (id !== "truco") own.push("guide");
    if (!solo) own.push("setup", "table", "times");
    if (!solo && id !== "truco") own.push("sample");
    expect(own.filter((file) => !has(`./${id}/${file}.ts`))).toEqual([]);
    const pages = ["", "rules/", solo ? "play/" : "local/"];
    if (game.lessons !== false) pages.push("learn/");
    expect(pages.filter((page) => !has(`../routes/${id}/${page}+page.svelte`))).toEqual([]);
  });

  it("say what they are of", () => {
    expect(files.filter((f) => f === `./${id}/entry.ts`)).toHaveLength(1);
    expect(isMessageKey(game.hint)).toBe(true);
    if (!solo) {
      expect(SETUPS[id].id).toBe(id);
      expect(TABLES[id]).toBeTruthy();
    }
  });
});

describe("the games' own texts", () => {
  const own = import.meta.glob<Record<"es" | "en", Record<string, string>>>("./*/messages.ts", {
    eager: true,
    import: "default",
  });

  it("don't write over the shared ones, nor over another game's", () => {
    const keys = [...Object.keys(es), ...Object.values(own).flatMap((m) => Object.keys(m.es))];
    expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([]);
  });

  it("start with their game's id", () => {
    for (const [path, { es }] of Object.entries(own)) {
      const id = path.split("/")[1];
      for (const key of Object.keys(es))
        expect(key === `hub.${id}` || key.startsWith(`${id}.`), key).toBe(true);
    }
  });
});
