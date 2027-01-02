import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENTRIES } from "./games";
import { GAME_TIMES } from "./gameTimes";
import { TIME_RANGE } from "./times.svelte";
import {
  changesOf,
  draftOf,
  emptyDraft,
  readDraft,
  withDraft,
  writePublished,
  type Published,
} from "./published";
import { SCENES } from "./victory/scenes";

const published: Published = {
  features: { shop: { site: false, app: true }, online: { site: true, app: false } },
  games: { escoba: "soon", truco: "ready" },
  times: { truco: { envido: 700, truco: 900 } },
  voices: { rock: ["patience"], shark: ["tasty"] },
};

describe("a draft over what is published", () => {
  const next: Published = {
    features: { shop: { site: true, app: true }, online: { site: true, app: false } },
    games: { chinchon: "soon", truco: "ready" },
    times: { checkers: { leg: 400 }, truco: { truco: 1000 } },
    voices: { rock: ["finished", "patience"] },
  };
  const draft = {
    features: { shop: { site: true } },
    games: { chinchon: "soon", escoba: "off" },
    times: { checkers: { leg: 400 }, truco: { envido: null, truco: 1000 } },
    voices: { rock: ["finished", "patience"], shark: [] },
  };

  it("holds only what is different, and gives it back", () => {
    expect(draftOf(published, next)).toEqual(draft);
    expect(withDraft(published, readDraft(draft))).toEqual(next);
  });

  it("is empty once it was released", () => {
    expect(changesOf(next, readDraft(draft))).toEqual([]);
  });

  it("forgets a feature that no longer exists", () => {
    const old = readDraft({ features: { gone: { site: true } } });
    expect(withDraft(published, old)).toEqual(published);
    expect(changesOf(published, old)).toEqual([]);
  });

  it("says its changes one by one", () => {
    expect(changesOf(published, readDraft(draft))).toEqual([
      { name: "shop", of: "site", from: "off", to: "on" },
      { name: "escoba", of: "game", from: "soon", to: "off" },
      { name: "chinchon", of: "game", from: "off", to: "soon" },
      { name: "truco", of: "time", time: "envido", from: "700 ms", to: "its own" },
      { name: "truco", of: "time", time: "truco", from: "900 ms", to: "1000 ms" },
      { name: "checkers", of: "time", time: "leg", from: "its own", to: "400 ms" },
      { name: "rock", of: "voices", from: "patience", to: "finished, patience" },
      { name: "shark", of: "voices", from: "tasty", to: "none" },
    ]);
  });

  it("turns off for everyone what it deprecates, and says only that", () => {
    const old = readDraft({ features: { online: { deprecated: true } } });
    const after = withDraft(published, old);
    expect(after.features.online).toEqual({ site: false, app: false, deprecated: true });
    expect(draftOf(published, after).features.online).toEqual({ site: false, deprecated: true });
    expect(changesOf(published, old)).toEqual([
      { name: "online", of: "feature", from: "in use", to: "deprecated" },
    ]);
    expect(JSON.parse(writePublished(after))).toEqual(after);
  });

  it("is read from the browser without what isn't one", () => {
    expect(
      readDraft({
        features: { shop: { site: "yes" } },
        games: { truco: 1 },
        times: { truco: { envido: "1" } },
        voices: { rock: "patience", shark: [1] },
      }),
    ).toEqual(emptyDraft());
    expect(readDraft(null)).toEqual(emptyDraft());
  });
});

describe("published.json", () => {
  const text = readFileSync("src/lib/published.json", "utf8");

  it("is written as /dev writes it", () => {
    expect(writePublished(JSON.parse(text))).toBe(text);
  });

  it("names only games there are", () => {
    const ids = ENTRIES.map((game) => game.id);
    for (const id of Object.keys(JSON.parse(text).games)) expect(ids).toContain(id);
  });

  it("has an avatar say only what it has recorded", () => {
    for (const [id, words] of Object.entries((JSON.parse(text) as Published).voices)) {
      const recorded = SCENES.find((s) => s.character === id)?.words.filter((w) => w.recorded);
      expect(recorded?.map((w) => w.id)).toEqual(expect.arrayContaining(words));
    }
  });

  it("sets only times there are, to something one can see", () => {
    for (const [game, times] of Object.entries((JSON.parse(text) as Published).times))
      for (const [key, ms] of Object.entries(times)) {
        expect(GAME_TIMES[game]?.[key], `${game}.${key}`).toBeDefined();
        expect(ms).toBeGreaterThanOrEqual(TIME_RANGE.min);
        expect(ms).toBeLessThanOrEqual(TIME_RANGE.max);
      }
  });
});
