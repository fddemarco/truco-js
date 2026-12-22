/** Between what the setup screens hold (`TableSetup`, the scoring) and a room's options. */
import type { GameOptions } from "$lib/api/client";
import { DEFAULT_SCORING, scoringSetup, type ScoringPrefs } from "$lib/scoring";
import { formatOf, PARTY_LEVELS, type Size, type TableSetup } from "$lib/setup/setup";

export type RoomSetup = Omit<TableSetup, "bots">;

const SIZE: Record<string, Size> = { pica_pica: 2, parejas: 4, parejas_pica_pica: 4 };

export function toOptions(
  setup: RoomSetup,
  scoring: ScoringPrefs,
  rest: Pick<GameOptions, "team_names" | "speed">,
): GameOptions {
  return {
    game: "truco",
    mode: setup.mode,
    format: formatOf(setup),
    scoring: scoringSetup(scoring),
    party: setup.party === "off" ? null : { intensity: setup.party },
    ...rest,
  };
}

/** What a room is set to. One against one says nothing about redondas: `soloRedondas` is kept. */
export function fromOptions(
  options: GameOptions,
  soloRedondas: boolean,
): { setup: RoomSetup; scoring: ScoringPrefs } {
  const size = SIZE[options.format ?? ""] ?? 6;
  const party = options.party?.intensity;
  return {
    setup: {
      size,
      soloRedondas:
        size === 2 ? soloRedondas : options.format === "parejas" || options.format === "redonda",
      mode: options.mode ?? "strict",
      party: PARTY_LEVELS.find((p) => p === party) ?? "off",
    },
    scoring: options.scoring
      ? {
          target: options.scoring.target ?? DEFAULT_SCORING.target,
          chains: options.scoring.chains ?? [],
        }
      : DEFAULT_SCORING,
  };
}
