/** Chinchón on this device, with its engine in TypeScript (`engine/`). */
import type { Schemas } from "$lib/api/client";
import type { Call, OfflineGame } from "$lib/local/game/tables";
import { luck } from "../local/game/luck.ts";
import { invalid } from "../local/game/platform.ts";
import { seatsOf } from "../local/game/seats.ts";
import { ChinchonTable } from "./engine/session.ts";
import { Match } from "./sim/game.ts";

export default {
  id: "chinchon",
  path: "chinchon",
  create(id, body: Schemas["ChinchonCreate"]) {
    const { deck = 50, limit = 100, minus_ten = true, rejoin = false } = body;
    const players = body.seats.length;
    if (players < 2 || players > 4) throw invalid("chinchón is played by 2 to 4"); // (C2.1)
    const config = { players, deck, limit, minusTen: minus_ten, rejoin };
    const seats = seatsOf(body.seats, (s) => s.level ?? "normal");
    const match = new Match(config, luck.rng.below(players)); // (C3.2)
    return new ChinchonTable(id, match, seats, body.speed ?? "normal", body.assisted ?? false);
  },
  moves: {
    "POST /play": (game, { token, body }: Call<Schemas["ChinchonPlay"]>) => game.play(token, body),
  },
} satisfies OfflineGame<ChinchonTable>;
