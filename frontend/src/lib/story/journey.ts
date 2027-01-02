/**
 * Where everything is on a league's map: the rivals' towns, the road between them and where
 * the player is on it. The maps and their points come from `tools/story/maps.py`.
 */
import places from "./places.json";
import type { Next } from "./league";
import { TIER_IDS, type Rival, type TierId } from "./tiers";

/** A point of a map, in percent of its width and its height. */
export type Point = [x: number, y: number];

interface Places {
  home: Point;
  /** Where the map of the league before is in this one. */
  inner: Point | null;
  /** Where all of it is played, if nobody travels. */
  town: Point | null;
  rivals: Record<string, Point>;
}
const PLACES = places as unknown as Record<TierId, Places>;

export const mapSrc = (tier: TierId): string => `/ui/story/${tier}.svg`;
export const homeOf = (tier: TierId): Point => PLACES[tier].home;
/** The one town where a league is played; null: each rival waits in theirs. */
export const townOf = (tier: TierId): Point | null => PLACES[tier].town;
export const placeOf = (tier: TierId, rival: Rival): Point => PLACES[tier].rivals[rival.id];

/** The player's way: home, and then each rival's town in the order they are played. */
export const roadOf = (tier: TierId, rivals: readonly Rival[]): Point[] => [
  homeOf(tier),
  ...rivals.map((rival) => placeOf(tier, rival)),
];

/**
 * Where the player is: at home until the league starts, then with the rival they play now. While
 * they wait for a trip they are still in the town before: they get there all at once.
 */
export function whereIs(road: readonly Point[], next: Next | null, waiting: boolean): Point {
  if (!next) return road[0];
  if (next.kind === "won" || next.kind === "lost") return road[road.length - 1];
  return (waiting && tripOf(road, next)?.[0]) || road[next.rival];
}

/** The two ends of the trip to the next rival: the second leg begins from the last one's town. A tie
 * is settled where the player already is, or as good as: nobody travels for it. */
export function tripOf(road: readonly Point[], next: Next | null): [Point, Point] | null {
  if (next?.kind !== "match") return null;
  const from = next.leg && next.rival === 1 ? road.length - 1 : next.rival - 1;
  return [road[from], road[next.rival]];
}

/** How many times larger each map is drawn than the next one draws it. */
const ZOOM = 7;

/**
 * How the map of `tier` is drawn while `current` is on screen. A smaller one shrinks into its
 * place in the next, and a larger one grows out of it, so that changing league zooms out or in.
 */
export function zoomOf(tier: TierId, current: TierId): string {
  const [mine, now] = [TIER_IDS.indexOf(tier), TIER_IDS.indexOf(current)];
  if (mine === now) return "none";
  const [x, y] = PLACES[TIER_IDS[mine < now ? mine + 1 : mine]].inner ?? [50, 50];
  return mine < now
    ? `translate(${x - 50}%, ${y - 50}%) scale(${1 / ZOOM})`
    : `translate(${(50 - x) * ZOOM}%, ${(50 - y) * ZOOM}%) scale(${ZOOM})`;
}
