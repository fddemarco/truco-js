/** Conga on this device, with its engine in TypeScript (`engine/`). */
import type { Schemas } from "$lib/api/client";
import type { Call, OfflineGame } from "$lib/local/game/tables";
import { luck } from "../local/game/luck.ts";
import { invalid } from "../local/game/platform.ts";
import { seatsOf } from "../local/game/seats.ts";
import { CongaMatch } from "./engine/game.ts";
import { CongaTable } from "./engine/session.ts";

export default {
  id: "conga",
  path: "conga",
  create(id, body: Schemas["CongaCreate"]) {
    const { deck = 40, limit = 100, rejoin = true } = body;
    const players = body.seats.length;
    if (players < 2 || players > 4) throw invalid("conga is played by 2 to 4"); // (K2.1)
    const config = { players, deck, limit, minusTen: true, rejoin, congaJokers: true };
    const seats = seatsOf(body.seats, (s) => s.level ?? "normal");
    const match = new CongaMatch(config, luck.rng.below(players)); // (K3.1)
    return new CongaTable(id, match, seats, body.speed ?? "normal", body.assisted ?? false);
  },
  moves: {
    "POST /play": (game, { token, body }: Call<Schemas["ChinchonPlay"]>) => game.play(token, body),
  },
} satisfies OfflineGame<CongaTable>;
