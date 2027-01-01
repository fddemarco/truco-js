/**
 * The setup of the card games whose options are a few values each (escoba, chinchón, chancho
 * va): each lists its options and the rest, from remembering the last table to the bot menu,
 * is here. Truco's (`truco.svelte.ts`) has more to it.
 */
import type { RoomOptions } from "$lib/api/client";
import { speedOf } from "$lib/animation";
import type { BotCard, BotGroup } from "$lib/components/BotGrid.svelte";
import { shownElo } from "$lib/elo";
import { flags } from "$lib/flags";
import type { TableGameId } from "$lib/games";
import { t, type MessageKey } from "$lib/i18n.svelte";
import { profile } from "$lib/profile.svelte";
import { parseChoice, type BotChoiceGroup } from "$lib/table/roster";
import {
  partyOf,
  type BotMenu,
  type BotSeat,
  type LastTable,
  type SetupGame,
  type Value,
} from "./game";

type Setting = Value | boolean;

/** One option: its values, and how the menus say it. Two booleans are a switch. */
export interface CardOption<O> {
  key: keyof O & string;
  values: readonly Setting[];
  start: Setting;
  label: MessageKey;
  hint?: (value: Setting) => string;
  /** A value's name; by default, itself. */
  name?: (value: Setting) => string;
  /** What the menu's button says of it, or null for nothing. */
  fact?: (value: Setting) => string | null;
}

export interface CardGame<O extends RoomOptions> {
  id: TableGameId & O["game"];
  name: string;
  path: string;
  /** The option that says how many play. One with a `label` is about something else: the main
   * choice of a game that is always for the same number of people. */
  size: Omit<CardOption<O>, "label" | "fact"> & { label?: MessageKey };
  places(options: O): number;
  teams?(options: O): boolean;
  title(options: O): string;
  options: CardOption<O>[];
  party: SetupGame<O>["party"];
  bots(label: (name: string) => string): BotChoiceGroup[];
  sharesDevice: boolean;
}

/** A switch for the move a dificil bot would make, on your turn. A game without it has hints only in
 * its lessons (docs/ui-decisions/2027-01-01-hints-are-for-the-lessons.md). */
export const HINTS = {
  key: "assisted",
  values: [false, true],
  start: false,
  label: "setup.hints",
  hint: () => t("setup.hintsHint"),
  fact: (on: Setting) => (on ? t("setup.hints").toLowerCase() : null),
} as const;

/** The server plays these bots at every table; the others play from this browser. */
const SERVER_ONLY_IN_PARTY: BotSeat = { kind: "bot", level: "dificil" };

function botMenu(groups: BotChoiceGroup[]): BotMenu {
  const all = groups.flatMap((g) => g.bots);
  const champion = all[0].value;
  const cards = new Map<string, BotCard>(
    all.map((b) => [b.value, { value: b.value, name: b.name, elo: b.elo }]),
  );
  return {
    key: "all",
    champion,
    card: (choice) => cards.get(choice) ?? null,
    describe(choice) {
      const { name, elo } = cards.get(choice) ?? { name: "", elo: undefined };
      const rated = elo && t("play.elo", { elo: shownElo(elo) });
      const first = choice === champion;
      return {
        title: first ? t("setup.champion") : name,
        sub: [first && name, rated].filter(Boolean).join(" · "),
      };
    },
    short: all.map((b) => ({
      ...cards.get(b.value)!,
      sub: b.value === champion ? t("setup.champion") : undefined,
    })),
    groups: () =>
      groups.map((g): BotGroup => ({
        title: t(`play.tierTitle.${g.tier}`),
        tone: g.tier,
        bots: g.bots.map((b) => cards.get(b.value)!),
      })),
    more: false,
    builds: false,
    dice: all.map((b) => b.value),
    seat(choice) {
      const bot = parseChoice(cards.has(choice) ? choice : champion);
      return "bot" in bot
        ? { kind: "client_bot", client_bot: bot.bot, level: "dificil" }
        : { kind: "bot", level: bot.level as BotSeat["level"] };
    },
    choiceOf: (bot) => (bot.startsWith("level:") ? bot : `bot:${bot}`),
  };
}

export function cardGame<O extends RoomOptions>(game: CardGame<O>): SetupGame<O> {
  const storage = `setup:${game.id}`;
  const own = [game.size, ...game.options];
  const get = (options: O, key: keyof O) => options[key] as Setting;
  const set = (options: O, key: keyof O, value: Setting) => ({ ...options, [key]: value }) as O;
  const nameOf = (option: Pick<CardOption<O>, "name">, value: Setting) =>
    option.name?.(value) ?? String(value);

  /** Options from untrusted stored data: anything the game can't play starts as usual. */
  function parse(raw: Record<string, unknown>): O {
    const kept = own.map(({ key, values, start }) => [
      key,
      values.includes(raw[key] as Setting) ? raw[key] : start,
    ]);
    const party = flags.party && game.party && partyOf(raw as RoomOptions);
    return {
      game: game.id,
      speed: speedOf(profile.timing),
      ...Object.fromEntries(kept),
      ...(party && { party: party === "off" ? null : { intensity: party } }),
    } as unknown as O;
  }

  return {
    id: game.id,
    name: game.name,
    load(): LastTable<O> {
      let last: { options?: Record<string, unknown>; bots?: Record<string, string> } = {};
      try {
        last = JSON.parse(localStorage.getItem(storage) ?? "{}") ?? {};
      } catch {
        // corrupt or no storage: start over
      }
      const bot = last.bots?.all;
      return {
        options: parse(last.options ?? {}),
        bots: typeof bot === "string" ? { all: bot } : {},
      };
    },
    save(last) {
      try {
        localStorage.setItem(storage, JSON.stringify(last));
      } catch {
        // Storage unavailable: the next table starts as usual.
      }
    },
    sizes: () => game.size.values.map((v) => ({ value: v as Value, label: nameOf(game.size, v) })),
    size: (options) => get(options, game.size.key) as Value,
    sizeLabel: () => (game.size.label ? t(game.size.label) : null),
    sizeHint: (options) => game.size.hint?.(get(options, game.size.key)) ?? null,
    resize: (options, size) => set(options, game.size.key, size),
    places: (options) => game.places(options),
    teams: (options) => game.teams?.(options) ?? false,
    title: (options) => game.title(options),
    facts: (options) => game.options.flatMap((o) => o.fact?.(get(options, o.key)) ?? []),
    fields: (options) =>
      game.options.map((o) => {
        const value = get(options, o.key);
        const shared = {
          id: o.key,
          label: t(o.label),
          hint: o.hint?.(value),
          changed: value !== o.start,
        };
        return typeof value === "boolean"
          ? { ...shared, kind: "toggle", on: value, set: (on) => set(options, o.key, on) }
          : {
              ...shared,
              kind: "choice",
              value,
              options: o.values.map((v) => ({ value: v as Value, label: nameOf(o, v) })),
              set: (v) => set(options, o.key, v),
            };
      }),
    get party() {
      return flags.party ? game.party : null;
    },
    bots: () =>
      botMenu(
        game.bots((name) =>
          t(
            (["facil", "normal", "dificil"].includes(name)
              ? `setup.level.${name}`
              : `${game.id}.bot.${name}`) as MessageKey,
          ),
        ),
      ),
    sharesDevice: game.sharesDevice,
    table(options, seats) {
      const party = partyOf(options) !== "off";
      return {
        path: game.path,
        body: {
          ...options,
          seats: seats.map((s) =>
            party && s.kind === "client_bot"
              ? { name: s.name, character: s.character, ...SERVER_ONLY_IN_PARTY }
              : s,
          ),
        },
      };
    },
  };
}
