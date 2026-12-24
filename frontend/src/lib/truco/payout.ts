/** What a finished truco pays in the app ($lib/shop/payout). */
import type { GameView } from "$lib/api/client";
import { DEFAULT_TARGET } from "$lib/scoring";
import type { GamePayout } from "$lib/shop/payout";

export default {
  won: (view, seat) => view.result?.winner === view.seats[seat].team,
  length: (view) => view.target / DEFAULT_TARGET,
} satisfies GamePayout<GameView>;
