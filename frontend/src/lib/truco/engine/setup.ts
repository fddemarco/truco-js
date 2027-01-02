/** Turns a request to create a truco game into its table, or says why it can't be played. */
import type { Schemas, SeatSetup } from "$lib/api/client";
import { invalid } from "../../local/game/platform.ts";
import { seatsOf } from "../../local/game/seats.ts";
import { PRESETS } from "./bots.ts";
import { isMixed, playersOf, type Config } from "./config.ts";
import { RULEBOOK, scoringError, type Scoring } from "./scoring.ts";
import { TrucoTable, type Settings } from "./session.ts";

type Create = Schemas["GameCreate"];

export function createTable(id: string, body: Create): TrucoTable {
  const config = configOf(body);
  const [a, b] = body.team_names ?? [];
  const names: [string, string] | null = a && b ? [a.trim(), b.trim()] : null;
  return new TrucoTable(
    id,
    config,
    seatsOf(body.seats, botOf),
    body.speed ?? "normal",
    names,
    dealsOf(body),
  );
}

function configOf({ mode = "strict", format = "rulebook", scoring }: Create): Config {
  const given = scoring ?? {};
  const all: Scoring = {
    ...RULEBOOK,
    ...given,
    chains: (given.chains ?? []).map(({ chain, quiero = null, no_quiero = null }) => ({
      chain,
      quiero,
      no_quiero,
    })),
  };
  // With no pica-pica hands the table doesn't play by that variant, so it doesn't say it does.
  if (!isMixed(format)) all.pica_pica = "sum";
  const wrong = scoringError(all);
  if (wrong) throw invalid(wrong);
  return { mode, format, scoring: all };
}

function botOf({ bot_preset }: SeatSetup): Settings {
  const preset = PRESETS.find((p) => p.key === (bot_preset || PRESETS[0].key));
  if (!preset) throw invalid(`Unknown bot preset ${bot_preset}`);
  return preset.settings as Settings;
}

/** The cards of a lesson, where nobody else plays against a deal they don't know is fixed. */
function dealsOf({
  deals,
  format,
  mode = "strict",
  seats,
}: Create): (Create["deals"] & object) | null {
  if (!deals) return null;
  const people = seats.filter((s) => s.kind === "human").length;
  if (format !== "pica_pica" || playersOf(format) !== 2 || mode !== "strict" || people !== 1)
    throw invalid("fixed deals are for one person against a bot, one against one, strict");
  for (const hand of [...deals.hands, ...(deals.match_point ? [deals.match_point] : [])])
    if (new Set(hand.flat()).size !== 6) throw invalid("a fixed deal repeats a card");
  return deals;
}
