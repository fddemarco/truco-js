/**
 * What each build has, as it was released (`published.json`), and what was changed over it in /dev
 * and isn't published yet (docs/adr/2026-12-26-dev-publishes-with-a-pull-request.md). No state and
 * no browser here: `$lib/flags` keeps the draft, and `$lib/publish` makes a pull request of it.
 */

/** Who plays: the site's visitors, or the players of the app from Google Play. */
export type Audience = "site" | "app";
/** The app opens the game, or announces it. */
export type InApp = "ready" | "soon";

export interface Published {
  features: Record<string, Record<Audience, boolean>>;
  /** The games the app has or announces. One that isn't here isn't in it. */
  games: Record<string, InApp>;
}

/** Only what is different from the published. */
export interface Draft {
  features: Record<string, Partial<Record<Audience, boolean>>>;
  games: Record<string, InApp | "off">;
}

export const emptyDraft = (): Draft => ({ features: {}, games: {} });

/** `published` with the draft over it. What the draft names and no longer exists is left out. */
export function withDraft(published: Published, draft: Draft): Published {
  const features = Object.fromEntries(
    Object.entries(published.features).map(([name, who]) => [
      name,
      { ...who, ...draft.features[name] },
    ]),
  );
  const games = Object.fromEntries(
    Object.entries({ ...published.games, ...draft.games })
      .filter((game): game is [string, InApp] => game[1] !== "off")
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
  return { features, games };
}

/** What `next` changes in `published`: the draft that `withDraft` turns back into it. */
export function draftOf(published: Published, next: Published): Draft {
  const draft = emptyDraft();
  for (const [name, who] of Object.entries(published.features))
    for (const audience of ["site", "app"] as const) {
      const on = next.features[name]?.[audience];
      if (on !== undefined && on !== who[audience]) (draft.features[name] ??= {})[audience] = on;
    }
  for (const id of new Set([...Object.keys(published.games), ...Object.keys(next.games)])) {
    const state = next.games[id] ?? "off";
    if (state !== (published.games[id] ?? "off")) draft.games[id] = state;
  }
  return draft;
}

/** A stored draft, without anything that isn't one. */
export function readDraft(stored: unknown): Draft {
  const draft = emptyDraft();
  const { features, games } = Object(stored) as { features?: unknown; games?: unknown };
  for (const [name, who] of Object.entries(Object(features) as Record<string, unknown>))
    for (const audience of ["site", "app"] as const) {
      const on = (Object(who) as Record<string, unknown>)[audience];
      if (typeof on === "boolean") (draft.features[name] ??= {})[audience] = on;
    }
  for (const [id, state] of Object.entries(Object(games) as Record<string, unknown>))
    if (state === "ready" || state === "soon" || state === "off") draft.games[id] = state;
  return draft;
}

export interface Change {
  /** A feature's flag or a game's id. */
  name: string;
  /** Null: a game, which only the app chooses. */
  audience: Audience | null;
  from: string;
  to: string;
}

/** The draft's changes one by one, to read before publishing and in the pull request. */
export function changesOf(published: Published, draft: Draft): Change[] {
  const word = (on: boolean) => (on ? "on" : "off");
  const next = withDraft(published, draft);
  const real = draftOf(published, next);
  return [
    ...Object.entries(real.features).flatMap(([name, who]) =>
      Object.entries(who).map(([audience, on]) => ({
        name,
        audience: audience as Audience,
        from: word(!on),
        to: word(on),
      })),
    ),
    ...Object.entries(real.games).map(([name, to]) => ({
      name,
      audience: null,
      from: published.games[name] ?? "off",
      to,
    })),
  ];
}

/** `published.json` as it is written: a line per feature and per game, as prettier leaves it. */
export function writePublished({ features, games }: Published): string {
  const lines = (of: Record<string, unknown>, value: (v: any) => string) => {
    const each = Object.entries(of).map(([k, v]) => `    ${JSON.stringify(k)}: ${value(v)}`);
    return each.length ? `{\n${each.join(",\n")}\n  }` : "{}";
  };
  const who = (f: Record<Audience, boolean>) => `{ "site": ${f.site}, "app": ${f.app} }`;
  return `{\n  "features": ${lines(features, who)},\n  "games": ${lines(games, (state) => JSON.stringify(state))}\n}\n`;
}
