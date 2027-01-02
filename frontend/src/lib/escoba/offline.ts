/** Escoba on this device, with its engine in TypeScript (`engine/`). */
import type { Schemas } from "$lib/api/client";
import { invalid } from "../local/game/platform.ts";
import { seatsOf } from "../local/game/seats.ts";
import type { Call, OfflineGame } from "$lib/local/game/tables";
import { EscobaTable, SEATINGS } from "./engine/session.ts";

export default {
  id: "escoba",
  path: "escoba",
  create(id, body: Schemas["EscobaCreate"]) {
    const { format = "pairs", target = 30, speed = "normal", assisted = false } = body;
    const { players } = SEATINGS[format];
    if (body.seats.length !== players) throw invalid(`${format} needs ${players} seats`);
    const seats = seatsOf(body.seats, (s) => s.level ?? "normal");
    return new EscobaTable(id, { format, target, assisted }, seats, speed);
  },
  moves: {
    "POST /play": (game, { token, body }: Call<Schemas["EscobaPlay"]>) =>
      game.play(token, body.card, body.take ?? [], body.since ?? null),
  },
} satisfies OfflineGame<EscobaTable>;
