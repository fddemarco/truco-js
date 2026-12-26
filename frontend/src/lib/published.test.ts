import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENTRIES } from "./games";
import {
  changesOf,
  draftOf,
  readDraft,
  withDraft,
  writePublished,
  type Published,
} from "./published";

const published: Published = {
  features: { shop: { site: false, app: true }, online: { site: true, app: false } },
  games: { escoba: "soon", truco: "ready" },
};

describe("a draft over what is published", () => {
  const next: Published = {
    features: { shop: { site: true, app: true }, online: { site: true, app: false } },
    games: { chinchon: "soon", truco: "ready" },
  };
  const draft = {
    features: { shop: { site: true } },
    games: { chinchon: "soon", escoba: "off" },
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
      { name: "shop", audience: "site", from: "off", to: "on" },
      { name: "escoba", audience: null, from: "soon", to: "off" },
      { name: "chinchon", audience: null, from: "off", to: "soon" },
    ]);
  });

  it("is read from the browser without what isn't one", () => {
    expect(readDraft({ features: { shop: { site: "yes" } }, games: { truco: 1 } })).toEqual({
      features: {},
      games: {},
    });
    expect(readDraft(null)).toEqual({ features: {}, games: {} });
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
});
