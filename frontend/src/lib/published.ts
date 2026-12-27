/**
 * What each build has, as it was released (`published.json`), and what was changed over it in /dev
 * and isn't published yet (docs/adr/2026-12-26-dev-publishes-with-a-pull-request.md). No state and
 * no browser here: `$lib/flags` keeps the draft, and `$lib/publish` makes a pull request of it.
 */

/** Who plays: the site's visitors, or the players of the app from Google Play. */
export type Audience = "site" | "app";
/**
 * The app opens the game, or announces it. Deprecated: nobody has it, on the site either, and what
 * is left is to delete its code.
 */
export type InApp = "ready" | "soon" | "deprecated";
/** Who has it. Deprecated, as a game: nobody, whatever the rest says. */
export type Feature = Record<Audience, boolean> & { deprecated?: true };

export interface Published {
  features: Record<string, Feature>;
  /** The games the app has or announces, and the deprecated. One that isn't here isn't in it. */
  games: Record<string, InApp>;
  /** For each game, the times in ms that aren't the ones it comes with (its `times.ts`). */
  times: Record<string, Record<string, number>>;
  /** For each avatar, the words that it can say as the MVP. One that isn't here says none. */
  voices: Record<string, string[]>;
}

/** Only what is different from the published. A null time: back to the one the game comes with. */
export interface Draft {
  features: Record<string, Partial<Record<keyof Feature, boolean>>>;
  games: Record<string, InApp | "off">;
  times: Record<string, Record<string, number | null>>;
  /** All of an avatar's, when any changed. */
  voices: Record<string, string[]>;
}

const SWITCHES = ["site", "app", "deprecated"] as const;
const STATES: readonly unknown[] = ["ready", "soon", "deprecated", "off"];

export const emptyDraft = (): Draft => ({ features: {}, games: {}, times: {}, voices: {} });
export const isEmpty = (draft: Draft): boolean =>
  Object.values(draft).every((part) => !Object.keys(part).length);

/** Entries by name, so that a change is always the same lines of the file. */
const sorted = <T>(of: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(of).sort(([a], [b]) => (a < b ? -1 : 1)));
const without = <T, U extends T>(of: Record<string, T>, keep: (value: T) => value is U) =>
  Object.fromEntries(Object.entries(of).filter((e): e is [string, U] => keep(e[1])));

/** Words in one line, always in the same order. */
const listed = (words: string[] = []): string => [...words].sort().join(", ") || "none";

function feature(all: Partial<Record<keyof Feature, boolean>>): Feature {
  if (all.deprecated) return { site: false, app: false, deprecated: true };
  return { site: !!all.site, app: !!all.app };
}

/** `published` with the draft over it. A feature of the draft that no longer exists is left out. */
export function withDraft(published: Published, draft: Draft): Published {
  const features = Object.fromEntries(
    Object.entries(published.features).map(([name, who]) => [
      name,
      feature({ ...who, ...draft.features[name] }),
    ]),
  );
  const games = without(
    { ...published.games, ...draft.games },
    (state): state is InApp => state !== "off",
  );
  const times: Published["times"] = {};
  for (const game of new Set([...Object.keys(published.times), ...Object.keys(draft.times)])) {
    const all = { ...published.times[game], ...draft.times[game] };
    const kept = without(all, (ms): ms is number => ms !== null);
    if (Object.keys(kept).length) times[game] = sorted(kept);
  }
  const voices = Object.entries({ ...published.voices, ...draft.voices })
    .filter(([, words]) => words.length)
    .map(([avatar, words]) => [avatar, [...words].sort()]);
  return {
    features,
    games: sorted(games),
    times: sorted(times),
    voices: sorted(Object.fromEntries(voices)),
  };
}

/** What `next` changes in `published`: the draft that `withDraft` turns back into it. */
export function draftOf(published: Published, next: Published): Draft {
  const draft = emptyDraft();
  for (const [name, who] of Object.entries(published.features)) {
    const wants = next.features[name];
    if (!wants) continue;
    for (const key of SWITCHES)
      if (!!wants[key] !== !!who[key]) (draft.features[name] ??= {})[key] = !!wants[key];
  }
  for (const id of new Set([...Object.keys(published.games), ...Object.keys(next.games)])) {
    const state = next.games[id] ?? "off";
    if (state !== (published.games[id] ?? "off")) draft.games[id] = state;
  }
  for (const game of new Set([...Object.keys(published.times), ...Object.keys(next.times)])) {
    const [was, wants] = [published.times[game] ?? {}, next.times[game] ?? {}];
    for (const key of new Set([...Object.keys(was), ...Object.keys(wants)]))
      if (was[key] !== wants[key]) (draft.times[game] ??= {})[key] = wants[key] ?? null;
  }
  for (const id of new Set([...Object.keys(published.voices), ...Object.keys(next.voices)])) {
    const [was, wants] = [published.voices[id] ?? [], next.voices[id] ?? []];
    if (listed(was) !== listed(wants)) draft.voices[id] = [...wants].sort();
  }
  return draft;
}

/** A stored draft, without anything that isn't one. */
export function readDraft(stored: unknown): Draft {
  const draft = emptyDraft();
  const entries = (of: unknown) => Object.entries(Object(of) as Record<string, unknown>);
  const { features, games, times, voices } = Object(stored) as Record<string, unknown>;
  for (const [name, who] of entries(features))
    for (const key of SWITCHES) {
      const on = (Object(who) as Record<string, unknown>)[key];
      if (typeof on === "boolean") (draft.features[name] ??= {})[key] = on;
    }
  for (const [id, state] of entries(games))
    if (STATES.includes(state)) draft.games[id] = state as InApp | "off";
  for (const [game, of] of entries(times))
    for (const [key, ms] of entries(of))
      if (ms === null || (typeof ms === "number" && Number.isFinite(ms)))
        (draft.times[game] ??= {})[key] = ms;
  for (const [id, words] of entries(voices))
    if (Array.isArray(words) && words.every((w) => typeof w === "string")) draft.voices[id] = words;
  return draft;
}

export interface Change {
  /** A feature's flag, a game's id, or an avatar's. */
  name: string;
  /** What of it: who has the feature, the feature itself, the game in the app, a time of it, or
   *  the avatar's voices. */
  of: Audience | "feature" | "game" | "time" | "voices";
  /** The time's name, when it is one. */
  time?: string;
  from: string;
  to: string;
}

/** The draft's changes one by one, to read before publishing and in the pull request. */
export function changesOf(published: Published, draft: Draft): Change[] {
  const word = (on: boolean) => (on ? "on" : "off");
  const real = draftOf(published, withDraft(published, draft));
  const changes: Change[] = [];
  for (const [name, { deprecated, ...who }] of Object.entries(real.features)) {
    if (deprecated !== undefined) {
      const [from, to] = deprecated ? ["in use", "deprecated"] : ["deprecated", "in use"];
      changes.push({ name, of: "feature", from, to });
    }
    // Deprecated says it all: nobody has it.
    if (!deprecated)
      for (const [of, on] of Object.entries(who))
        changes.push({ name, of: of as Audience, from: word(!on), to: word(on) });
  }
  for (const [name, to] of Object.entries(real.games))
    changes.push({ name, of: "game", from: published.games[name] ?? "off", to });
  for (const [name, times] of Object.entries(real.times))
    for (const [time, ms] of Object.entries(times)) {
      const said = (n: number | null | undefined) => (n == null ? "its own" : `${n} ms`);
      const from = said(published.times[name]?.[time]);
      changes.push({ name, of: "time", time, from, to: said(ms) });
    }
  for (const [name, words] of Object.entries(real.voices))
    changes.push({ name, of: "voices", from: listed(published.voices[name]), to: listed(words) });
  return changes;
}

/** `published.json` as it is written: a line per feature, game, time and avatar, as prettier leaves it. */
export function writePublished({ features, games, times, voices }: Published): string {
  const block = (of: Record<string, unknown>, pad: string, value: (v: any) => string) => {
    const each = Object.entries(of).map(([k, v]) => `${pad}  ${JSON.stringify(k)}: ${value(v)}`);
    return each.length ? `{\n${each.join(",\n")}\n${pad}}` : "{}";
  };
  const who = (f: Feature) =>
    `{ "site": ${f.site}, "app": ${f.app}${f.deprecated ? ', "deprecated": true' : ""} }`;
  const parts = [
    `  "features": ${block(features, "  ", who)}`,
    `  "games": ${block(games, "  ", (state) => JSON.stringify(state))}`,
    `  "times": ${block(times, "  ", (of) => block(of, "    ", String))}`,
    `  "voices": ${block(voices, "  ", (words: string[]) => `[${words.map((w) => JSON.stringify(w)).join(", ")}]`)}`,
  ];
  return `{\n${parts.join(",\n")}\n}\n`;
}
