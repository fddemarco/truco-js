/** Turns a request to create a truco game into its table, or says why it can't be played. */
import type { Schemas, SeatSetup } from "$lib/api/client";
import { CHARACTER_LABELS } from "../../avatar/avatar.ts";
import { assignCharacters, invalid } from "../../local/game/platform.ts";
import { PRESETS } from "./bots.ts";
import { isMixed, playersOf, type Config } from "./config.ts";
import { RULEBOOK, scoringError, type Scoring } from "./scoring.ts";
import { TrucoTable, type TrucoSeat } from "./session.ts";

type Create = Schemas["GameCreate"];

export function createTable(id: string, body: Create): TrucoTable {
  const config = configOf(body);
  const [a, b] = body.team_names ?? [];
  const names: [string, string] | null = a && b ? [a.trim(), b.trim()] : null;
  return new TrucoTable(
    id,
    config,
    seatsOf(body.seats),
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

function seatsOf(setups: SeatSetup[]): TrucoSeat[] {
  const bots = setups.map((setup) => {
    if (setup.kind !== "bot") return null;
    const preset = PRESETS.find((p) => p.key === (setup.bot_preset || PRESETS[0].key));
    if (!preset) throw invalid(`Unknown bot preset ${setup.bot_preset}`);
    return preset.settings as TrucoSeat["bot"];
  });
  const characters = assignCharacters(setups.map((s) => s.character));
  return setups.map((setup, i) => {
    const { kind, client_bot } = setup;
    if (kind === "client_bot" && !client_bot)
      throw invalid("a client_bot seat needs its client_bot name");
    const human = kind === "human";
    const unnamed = human ? `Jugador ${i + 1}` : CHARACTER_LABELS[characters[i]].en;
    return {
      kind: human ? "human" : "bot",
      name: setup.name?.trim() || unnamed,
      character: characters[i],
      marker: human ? null : (setup.marker ?? null),
      bot: bots[i],
      client_bot: kind === "client_bot" ? client_bot! : null,
      token: null,
      last_seen_ms: 0,
      look: null,
    };
  });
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
