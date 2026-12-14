/**
 * Markers: 30 badges worn over a bot's picture, so team bots and custom bots can be told
 * apart at the table. The keys are the server's (`Marker`, app/games/characters.py); the art is
 * generated (`pnpm gen-cards`: static/ui/markers/<key>.svg) from the colours in markers.json.
 */
import data from "./markers.json" with { type: "json" };
import type { Marker } from "$lib/api/client";

export type MarkerInfo = { key: Marker; color: string; es: string; en: string };

export const MARKERS = data as MarkerInfo[];

const KEYS = new Set<string>(MARKERS.map((m) => m.key));

export function isMarker(x: unknown): x is Marker {
  return typeof x === "string" && KEYS.has(x);
}

export function markerUrl(marker: Marker): string {
  return `/ui/markers/${marker}.svg`;
}

export function markerName(marker: Marker, locale: "es" | "en"): string {
  return MARKERS.find((m) => m.key === marker)?.[locale] ?? marker;
}
