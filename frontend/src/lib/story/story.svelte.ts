/**
 * How far the player is in the story mode, kept on this device
 * (docs/adr/2026-12-27-story-progress-stays-on-the-device.md). Storage can be missing or blocked:
 * the story then lives for the session.
 */
import type { Character } from "$lib/avatar/avatar";
import { flags } from "$lib/flags";
import { log } from "$lib/log";
import type { VersionId } from "$lib/setup/variants";
import { hasFull, spend } from "$lib/shop/purse.svelte";
import { COMIC_IDS, DRAWN, type ComicId } from "./comics/comics";
import {
  due,
  legAgainst,
  newLeague,
  nextFor,
  parseLeague,
  PLAYER,
  versionFor,
  withPartido,
  type League,
  type Next,
} from "./league";
import { prizeOf, SECRET } from "./prizes";
import { meet, ROCA, TIER_IDS, TIERS, toWin, type Rival, type Tier, type TierId } from "./tiers";

/** Who the player is in the story. The other one, Roca's other pupil, is a rival. */
export const HEROES = ["novato", "novata"] as const;
export type Hero = (typeof HEROES)[number];
/** Who can be chosen: Novata waits for a story of her own. */
export const heroes = (): readonly Hero[] =>
  HEROES.filter((hero) => hero !== "novata" || flags.novataStory);

/** The hero that was stored. Whoever had begun with one who can't be chosen now goes on as the
 * other, with all they have won. */
function parseHero(raw: unknown): Hero | null {
  const hero = HEROES.find((each) => each === raw);
  return !hero || heroes().includes(hero) ? (hero ?? null) : heroes()[0];
}

/** `series` is against a league's champion, where there is one, and `final` the one against Roca,
 * which comes after it and has no rival number. */
export const KINDS = ["match", "playoff", "series", "final"] as const;
export type Kind = (typeof KINDS)[number];

/** The partido on the table: its game's id, and what it is worth. */
export interface StoryTable {
  id: string;
  tier: TierId;
  kind: Kind;
  /** Which of the league's rivals, from 1; the champion's number in the final. */
  rival: number;
}

export interface Story {
  hero: Hero | null;
  /** The leagues won, which open the next one, and the last one the series against its champion. */
  won: TierId[];
  /** The champions beaten in their series. */
  beaten: TierId[];
  leagues: Partial<Record<TierId, League>>;
  /** Each series being played, or as it ended: the player's partidos first. */
  series: Partial<Record<TierId, [number, number]>>;
  table: StoryTable | null;
  /** What each league waits for before its next partido: a trip, or its start. */
  waits: Partial<Record<TierId, Wait>>;
  /** The rivals, by id, who lost a partido to the player: each opens its bot (`opens.ts`). */
  bested: string[];
  /** Whether Roca was beaten. */
  final: boolean;
  /** The comics already seen, or skipped. */
  read: ComicId[];
  /** The partido where Roca teaches (`lesson/`): its game's id while it is on the table, and
   * whether it was played to its end, or skipped. */
  lesson: string | null;
  taught: boolean;
  /** The leagues whose class was had, or skipped, out of a comic. */
  classes: TierId[];
  /** Whether the player said no to Roca's invitation to the first league: he asks again. */
  declined: boolean;
}

export interface Wait {
  /** When it began, by this device's clock (epoch ms). */
  from: number;
  minutes: number;
}

const KEY = "story";
const fresh = (): Story => ({
  hero: null,
  won: [],
  beaten: [],
  leagues: {},
  series: {},
  table: null,
  waits: {},
  bested: [],
  final: false,
  read: [],
  lesson: null,
  taught: false,
  classes: [],
  declined: false,
});

const RIVAL_IDS = TIER_IDS.flatMap((tier) => TIERS[tier].rivals.map(({ id }) => id));

const isTier = (value: unknown): value is TierId => TIER_IDS.some((id) => id === value);
const isCount = (value: unknown, most: number) =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= most;

function parseTable(raw: unknown): StoryTable | null {
  if (!raw || typeof raw !== "object") return null;
  const { id, tier, kind, rival } = raw as Record<string, unknown>;
  if (typeof id !== "string" || !isTier(tier) || !isCount(rival, TIERS[tier].rivals.length))
    return null;
  const known = KINDS.find((each) => each === kind);
  if (known === "series" && !TIERS[tier].series) return null; // it had one before
  return !known || rival === PLAYER ? null : { id, tier, kind: known, rival: Number(rival) };
}

/** A stored story: what can't be read is left out, and the rest is kept. */
export function parseStory(raw: string | null): Story {
  let data: Record<string, unknown> | null = null;
  try {
    data = JSON.parse(raw ?? "null");
  } catch {
    // not ours
  }
  if (!data || typeof data !== "object") return fresh();
  const tiers = (value: unknown) =>
    Array.isArray(value) ? TIER_IDS.filter((id) => value.includes(id)) : [];
  const story: Story = {
    ...fresh(),
    hero: parseHero(data.hero),
    won: tiers(data.won),
    beaten: tiers(data.beaten),
    table: parseTable(data.table),
    bested: RIVAL_IDS.filter((id) => Array.isArray(data.bested) && data.bested.includes(id)),
    final: data.final === true,
    read: COMIC_IDS.filter((id) => Array.isArray(data.read) && data.read.includes(id)),
    lesson: typeof data.lesson === "string" ? data.lesson : null,
    taught: data.taught === true,
    classes: tiers(data.classes),
    declined: data.declined === true,
  };
  const leagues = Object(data.leagues) as Record<string, unknown>;
  const series = Object(data.series) as Record<string, unknown>;
  const waits = Object(data.waits) as Record<string, Partial<Wait> | null>;
  for (const id of TIER_IDS) {
    const { from, minutes } = waits[id] ?? {};
    if (Number.isSafeInteger(from) && isCount(minutes, 24 * 60))
      story.waits[id] = { from: from!, minutes: minutes! };
    const league = parseLeague(TIERS[id], leagues[id]);
    if (league) story.leagues[id] = league;
    const partidos = series[id];
    const need = toWin(TIERS[id].series?.bestOf ?? 0);
    if (
      TIERS[id].series &&
      Array.isArray(partidos) &&
      partidos.length === 2 &&
      partidos.every((n) => isCount(n, need)) &&
      partidos[0] + partidos[1] < 2 * need
    )
      story.series[id] = [partidos[0], partidos[1]];
  }
  return story;
}

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let kept = $state.raw<Story>(parseStory(stored()));

/** The story as it is now. */
export const story = (): Story => kept;

function change(changes: Partial<Story>): void {
  kept = { ...kept, ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // not kept; fine for this session
  }
}

/** A league with the rivals this player meets. */
export const tierOf = (tier: TierId): Tier => meet(TIERS[tier], kept.hero);

/** Who is across the table in a partido. */
export const rivalOf = (tier: TierId, kind: Kind, rival: number): Rival =>
  kind === "final" ? ROCA : tierOf(tier).rivals[rival - 1];

/** What the player wears: each league won changes one thing. */
export function look(): Character {
  const hero = kept.hero ?? "novato";
  const last = TIER_IDS.findLast((id) => kept.won.includes(id));
  return last ? `${hero}_${last}` : hero;
}

const having = (tiers: readonly TierId[], tier: TierId) =>
  TIER_IDS.filter((id) => id === tier || tiers.includes(id));

/** The first league is open to anyone, and each of the others to whoever won the one before. */
export function isOpen(tier: TierId): boolean {
  const before = TIER_IDS[TIER_IDS.indexOf(tier) - 1];
  return !before || kept.won.includes(before);
}

/** The league the story goes on in: the first one not won, or the last. */
export const currentTier = (): TierId =>
  TIER_IDS.find((id) => !kept.won.includes(id)) ?? TIER_IDS[TIER_IDS.length - 1];

/** Whether this player can wear an avatar: it is everybody's, or they won it. */
export function isWon(character: Character): boolean {
  if (character === SECRET) return kept.final;
  const prize = prizeOf(character);
  return !prize || (prize.champion ? kept.beaten : kept.won).includes(prize.tier);
}

export function chooseHero(hero: Hero): void {
  change({ hero });
  log.info("story.started", { hero });
}

/** Whether Roca waits at the club: the world champion lost their series. */
export const finalIsOpen = (): boolean => kept.beaten.includes(TIER_IDS[TIER_IDS.length - 1]);

/* ---------- Comics ---------- */

/** What opens each league: its comics, one after the other. */
const OPENS: Partial<Record<TierId, readonly ComicId[]>> = {
  barrial: ["opening", "teacher"],
  provincial: ["road"],
  nacional: ["country"],
  mundial: ["world"],
};

/** What is seen on arriving at each rival of a league, in their order, before playing them. */
const ARRIVALS: Partial<Record<TierId, readonly ComicId[]>> = {
  nacional: ["mendoza", "tucuman", "cordoba", "mardel", "ushuaia"],
};

/** A league's comics, if it has any with this player in them. */
export const comicsOf = (tier: TierId): ComicId[] =>
  (OPENS[tier] ?? []).filter((comic) => DRAWN[comic].includes(kept.hero ?? "novato"));

/** The comic that goes on after the partido where Roca teaches: it waits for it. */
const AFTER_LESSON: ComicId = "teacher";

/** A league's first comic still to see, for whoever hasn't started it. */
function unread(tier: TierId): ComicId | null {
  if (!kept.hero || !isOpen(tier) || kept.leagues[tier] || kept.won.includes(tier)) return null;
  return comicsOf(tier).find((comic) => !kept.read.includes(comic)) ?? null;
}

/** Whether a league still has a comic, or the lesson between them, before it starts. */
export const comicsLeft = (tier: TierId): boolean => unread(tier) !== null;

/** Whether what comes now in a league is Roca's lesson. */
export const lessonDue = (tier: TierId): boolean => !kept.taught && unread(tier) === AFTER_LESSON;

/** The comic that comes once the last league's champion is beaten, before the last partido, and
 * the one that ends the story, once Roca is. */
const BEFORE_FINAL: ComicId = "truth";
const AFTER_FINAL: ComicId = "equals";
function finalComic(tier: TierId): ComicId | null {
  if (tier !== TIER_IDS[TIER_IDS.length - 1] || !finalIsOpen()) return null;
  const told = kept.final ? [BEFORE_FINAL, AFTER_FINAL] : [BEFORE_FINAL];
  return (
    told.find(
      (comic) => DRAWN[comic].includes(kept.hero ?? "novato") && !kept.read.includes(comic),
    ) ?? null
  );
}

/** The comic of the place where the player has just arrived: once the trip is over, and before the
 * first partido against its rival. */
function arrival(tier: TierId, now?: number): ComicId | null {
  const next = nextIn(tier);
  if (next?.kind !== "match" || next.won.some(Boolean)) return null;
  if (kept.table || kept.won.includes(tier) || waitLeft(tier, now)) return null;
  const comic = ARRIVALS[tier]?.[next.rival - 1];
  return comic && DRAWN[comic].includes(kept.hero ?? "novato") && !kept.read.includes(comic)
    ? comic
    : null;
}

/** The comic to show now, if that is what comes. */
export const comicDue = (tier: TierId, now?: number): ComicId | null =>
  lessonDue(tier) ? null : (unread(tier) ?? arrival(tier, now) ?? finalComic(tier));

export const readComic = (comic: ComicId): void =>
  change({ read: COMIC_IDS.filter((id) => id === comic || kept.read.includes(id)) });

/** Roca has dealt his lesson. */
export const sitWithRoca = (id: string): void => change({ lesson: id });
/** The lesson got to match point, or was skipped: the comic goes on. */
export function taught(): void {
  log.info("story.taught", { game_id: kept.lesson });
  change({ lesson: null, taught: true });
}
/** The player gave the lesson up: it can be played again. */
export const leaveRoca = (): void => change({ lesson: null });

/** Whether Roca's class comes now, by itself: before a league that no comic of the player's tells
 * the way to. The first one's is the lesson. */
export const classDue = (tier: TierId): boolean =>
  tier !== TIER_IDS[0] &&
  !!kept.hero &&
  isOpen(tier) &&
  !comicsOf(tier).length &&
  !kept.leagues[tier] &&
  !kept.won.includes(tier) &&
  !kept.classes.includes(tier);
export const hadClass = (tier: TierId): void => change({ classes: having(kept.classes, tier) });

/** Whether Roca still has to invite the player to the first league: after its comics, until they
 * say yes. Saying yes starts it. */
export const invitationDue = (tier: TierId): boolean =>
  tier === TIER_IDS[0] &&
  !!kept.hero &&
  !kept.leagues[tier] &&
  !kept.won.includes(tier) &&
  !comicsLeft(tier);
export function decline(): void {
  log.info("story.declined");
  change({ declined: true });
}

/* ---------- Trips and rests ---------- */

const MINUTE = 60_000;

/** The milliseconds a league still waits. Only where there are fósforos to skip it with, not for
 * whoever has Ignitro completo, and never more than the whole wait, whatever was done to the clock. */
export function waitLeft(tier: TierId, now = Date.now()): number {
  const wait = kept.waits[tier];
  if (!wait || !flags.shop || hasFull()) return 0;
  const whole = wait.minutes * MINUTE;
  return Math.min(whole, Math.max(0, wait.from + whole - now));
}

/** The fósforos that a minute costs: the rests are hours, so theirs are cheaper
 * (docs/adr/2026-12-30-skipping-a-wait-is-expensive.md). */
const A_MINUTE = { trip: 20, rest: 2 };

/** Whether a league waits for a trip, and not to start. */
export const isTravelling = (tier: TierId): boolean =>
  nextIn(tier)?.kind === "match" && !!kept.leagues[tier]?.matches.length;

/** What skipping what is `left` of a wait costs, in tens of fósforos. */
export const skipPrice = (tier: TierId, left: number): number =>
  Math.ceil(((left / MINUTE) * A_MINUTE[isTravelling(tier) ? "trip" : "rest"]) / 10) * 10;

/** Arrive now, for its price. False when it couldn't be paid. */
export async function skipWait(tier: TierId): Promise<boolean> {
  const price = skipPrice(tier, waitLeft(tier));
  if (!(await spend("wait", price))) return false;
  change({ waits: { ...kept.waits, [tier]: undefined } });
  log.info("story.wait_skipped", { tier, price });
  return true;
}

function wait(tiers: Partial<Record<TierId, number>>): void {
  const from = Date.now();
  const added = Object.entries(tiers).map(([tier, minutes]) => [tier, { from, minutes }]);
  change({ waits: { ...kept.waits, ...Object.fromEntries(added) } });
}

/** After a partido of a league: the trip to the next rival, or the rest until a league starts. */
function moveOn(tier: TierId): void {
  const next = nextIn(tier);
  if (next?.kind === "match" && !next.won.some(Boolean)) wait({ [tier]: TIERS[tier].trip });
  else if (next?.kind === "lost") wait({ [tier]: TIERS[tier].rest });
  else if (next?.kind === "won") {
    const after = TIER_IDS[TIER_IDS.indexOf(tier) + 1];
    const opened = after && !kept.leagues[after] ? { [after]: TIERS[after].rest } : {};
    wait({ [tier]: TIERS[tier].rest, ...opened });
  }
}

/** Play a league from its first round, whatever the last time went like. Leaving one halfway
 * rests as if it had ended. */
export function startLeague(tier: TierId, seed = Math.floor(Math.random() * 2 ** 32)): void {
  const { table } = kept;
  if (!isOpen(tier) || (table?.tier === tier && ["match", "playoff"].includes(table.kind))) return;
  const left = ["match", "playoff"].includes(nextIn(tier)?.kind ?? "");
  change({ leagues: { ...kept.leagues, [tier]: newLeague(TIERS[tier], seed) } });
  if (left) wait({ [tier]: TIERS[tier].rest });
  log.info("story.league_started", { tier });
}

/** What comes now in a league; null when it hasn't started or its other partidos are missing. */
export function nextIn(tier: TierId): Next | null {
  const league = kept.leagues[tier];
  return league ? nextFor(TIERS[tier], league) : null;
}

/** The version of truco of the player's next partido against a rival of a league. */
export function versionIn(tier: TierId, rival: number): VersionId | undefined {
  const league = kept.leagues[tier];
  return versionFor(TIERS[tier], rival, league ? legAgainst(league, rival) : 0, league?.seed ?? 0);
}

export type SeriesState = "locked" | "playing" | "won" | "lost";

/** How the series against a league's champion goes: `locked` too where there is none. */
export function seriesState(tier: TierId): SeriesState {
  const { series } = TIERS[tier];
  if (!series || !kept.won.includes(tier)) return "locked";
  const [mine, theirs] = kept.series[tier] ?? [0, 0];
  const need = toWin(series.bestOf);
  return mine >= need ? "won" : theirs >= need ? "lost" : "playing";
}

/** Play a series from its first partido. */
export function startSeries(tier: TierId): void {
  if (seriesState(tier) === "locked" || kept.table?.kind === "series") return;
  change({ series: { ...kept.series, [tier]: [0, 0] } });
  log.info("story.series_started", { tier });
}

/** A partido of the story was dealt: until it ends, it is the only one. */
export function sit(table: StoryTable): void {
  justBested = null;
  change({ table });
}

let justBested = $state<string | null>(null);
/** The rival beaten for the first time in the last partido, until the next one is dealt. */
export const newlyBested = (): string | null => justBested;

/** The partido on the table ended, with the player's points and the rival's: whoever has more won.
 * Any other game, or this one told again, changes nothing. */
export async function finish(id: string, points: readonly [number, number]): Promise<void> {
  const { table } = kept;
  if (table?.id !== id) return;
  const { tier, kind, rival } = table;
  const won = points[0] > points[1];
  log.info("story.partido", {
    tier,
    kind,
    rival: rivalOf(tier, kind, rival).id,
    points: points.join("-"),
  });
  if (kind === "final") {
    change({ table: null, final: kept.final || won });
    return;
  }
  const { id: who } = TIERS[tier].rivals[rival - 1];
  if (won && !kept.bested.includes(who)) {
    justBested = who;
    change({ bested: RIVAL_IDS.filter((id) => id === who || kept.bested.includes(id)) });
  }
  if (kind === "series") {
    const [mine, theirs] = kept.series[tier] ?? [0, 0];
    const now: [number, number] = won ? [mine + 1, theirs] : [mine, theirs + 1];
    change({ table: null, series: { ...kept.series, [tier]: now } });
    if (seriesState(tier) === "won") change({ beaten: having(kept.beaten, tier) });
    return;
  }
  const league = kept.leagues[tier];
  const playoff = kind === "playoff";
  const leg = league && !playoff ? legAgainst(league, rival) : 0;
  const match = { a: PLAYER, b: rival, leg, playoff };
  change({
    table: null,
    leagues: league
      ? { ...kept.leagues, [tier]: withPartido(league, match, points) }
      : kept.leagues,
  });
  await catchUp(tier);
  moveOn(tier);
}

/** Plays what the others owe to a league, and keeps it as won once the player is first. It is
 * called again when the page opens, in case the app was closed halfway. */
export async function catchUp(tier: TierId): Promise<void> {
  const league = kept.leagues[tier];
  if (!league) return;
  if (due(TIERS[tier], league).length) {
    const { playField } = await import("./field");
    const played = await playField(TIERS[tier], league);
    if (kept.leagues[tier] !== league) return; // started again meanwhile
    change({ leagues: { ...kept.leagues, [tier]: played } });
  }
  if (nextIn(tier)?.kind === "won" && !kept.won.includes(tier)) {
    change({ won: having(kept.won, tier) });
    log.info("story.league_won", { tier });
  }
}

/** For /dev and the tests. */
export const setStory = (next: Partial<Story>): void => change({ ...fresh(), ...next });
