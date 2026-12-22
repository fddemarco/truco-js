/**
 * What a truco table is set up with, shared by the screens that create one: how many play, the
 * options of its floating menus and the bots. The last table's settings are kept in this
 * browser, so the next one starts from them.
 */
import type { Format, RuleMode } from "$lib/api/client";

/** How many sit at the table: 1 v 1, 2 v 2 and 3 v 3. */
export const SIZES = [2, 4, 6] as const;
export type Size = (typeof SIZES)[number];

export const PARTY_LEVELS = ["off", "suave", "normal", "caos"] as const;
export type PartyLevel = (typeof PARTY_LEVELS)[number];

export interface TableSetup {
  size: Size;
  /** 2 v 2 and 3 v 3 without pica-pica manos. */
  soloRedondas: boolean;
  mode: RuleMode;
  party: PartyLevel;
  /** The bot chosen for each size ($lib/setup/bots); none: its champion. */
  bots: Partial<Record<Size, string>>;
}

export const DEFAULT_SETUP: TableSetup = {
  size: 2,
  soloRedondas: false,
  mode: "strict",
  party: "off",
  bots: {},
};

export const versus = (size: Size): string => `${size / 2} v ${size / 2}`;

/** The engine's format: pica-pica one against one; with partners, mixed unless only redondas. */
export function formatOf({
  size,
  soloRedondas,
}: Pick<TableSetup, "size" | "soloRedondas">): Format {
  if (size === 2) return "pica_pica";
  if (size === 4) return soloRedondas ? "parejas" : "parejas_pica_pica";
  return soloRedondas ? "redonda" : "reglamento";
}

const KEY = "tableSetup";

/** A setup from untrusted stored data: anything invalid falls back to the default. */
export function parseSetup(raw: string | null): TableSetup {
  let data: Record<string, unknown> = {};
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") data = parsed;
  } catch {
    // corrupt: start over
  }
  const stored = data.bots && typeof data.bots === "object" ? data.bots : {};
  const bots: TableSetup["bots"] = {};
  for (const size of SIZES) {
    const bot = (stored as Record<string, unknown>)[size];
    if (typeof bot === "string") bots[size] = bot;
  }
  return {
    size: SIZES.find((s) => s === data.size) ?? DEFAULT_SETUP.size,
    soloRedondas: data.soloRedondas === true,
    mode: data.mode === "interactive" ? "interactive" : "strict",
    party: PARTY_LEVELS.find((p) => p === data.party) ?? DEFAULT_SETUP.party,
    bots,
  };
}

export function loadSetup(): TableSetup {
  try {
    return parseSetup(localStorage.getItem(KEY));
  } catch {
    return parseSetup(null);
  }
}

export function saveSetup(setup: TableSetup): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(setup));
  } catch {
    // Storage unavailable: the next table starts from the defaults.
  }
}
