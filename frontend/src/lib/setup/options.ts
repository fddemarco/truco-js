/** Between what truco remembers of a table (`TableSetup`, the scoring) and its options. */
import type { GameOptions } from "$lib/api/client";
import { updateProfile } from "$lib/profile.svelte";
import { DEFAULT_SCORING, scoringSetup, type ScoringPrefs } from "$lib/scoring";
import { formatOf, loadSetup, type Size, type TableSetup } from "./setup";

export type RoomSetup = Omit<TableSetup, "bots">;

const SIZE: Record<string, Size> = { pica_pica: 2, pairs: 4, pairs_pica_pica: 4 };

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
    ...rest,
  };
}

/** What a room is set to. One against one says nothing about full tables: `soloFullTables` is kept. */
export function fromOptions(
  options: GameOptions,
  soloFullTables: boolean,
): { setup: RoomSetup; scoring: ScoringPrefs } {
  const size = SIZE[options.format ?? ""] ?? 6;
  return {
    setup: {
      size,
      soloFullTables:
        size === 2 ? soloFullTables : options.format === "pairs" || options.format === "full_table",
      mode: options.mode ?? "strict",
    },
    scoring: options.scoring
      ? {
          target: options.scoring.target ?? DEFAULT_SCORING.target,
          chains: options.scoring.chains ?? [],
          falta: options.scoring.falta ?? DEFAULT_SCORING.falta,
          flor: options.scoring.flor ?? DEFAULT_SCORING.flor,
          early_fold: options.scoring.early_fold ?? DEFAULT_SCORING.early_fold,
          pica_pica: options.scoring.pica_pica ?? DEFAULT_SCORING.pica_pica,
        }
      : DEFAULT_SCORING,
  };
}

export const read = (options: GameOptions) => fromOptions(options, loadSetup().soloFullTables);

/** The table alternates full tables with pica-pica, so how a pica-pica hand is scored matters.
 * One against one there is a single duel and nothing to compare. */
export const playsPicaPica = ({ size, soloFullTables }: RoomSetup): boolean =>
  size > 2 && !soloFullTables;

/** The scoring this table plays by: a variant kept from another size may not apply to it. */
export function scoringInPlay(options: GameOptions): ScoringPrefs {
  const { setup, scoring } = read(options);
  return playsPicaPica(setup) ? scoring : { ...scoring, pica_pica: DEFAULT_SCORING.pica_pica };
}

/** The options with something changed. */
export function change(
  options: GameOptions,
  changes: Partial<RoomSetup>,
  scoring?: ScoringPrefs,
): GameOptions {
  const { setup, scoring: before } = read(options);
  const { team_names, speed } = options;
  return toOptions({ ...setup, ...changes }, scoring ?? before, { team_names, speed });
}

/** The points are part of the profile: changing them is remembered at once. */
export function withScoring(options: GameOptions, scoring: ScoringPrefs): GameOptions {
  updateProfile({ scoring });
  return change(options, {}, scoring);
}
