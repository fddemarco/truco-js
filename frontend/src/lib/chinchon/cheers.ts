/** How great chinchón's plays are, for the words over the table ($lib/cheers). Measured in 7,000
 * throws of the normal bots: 10% cut, 1% cut with every card in juegos, and a chinchón is rarer than
 * one in 5,000. */
import type { GameCheers } from "$lib/cheers/grade";
import type { ChinchonBeat } from "./session.svelte";

export default {
  level({ events, view }, ours) {
    const cut = events.find((e) => e.kind === "cortar");
    if (!cut || !ours(cut.seat)) return 0;
    if (events.some((e) => e.kind === "chinchon")) return 3;
    const down = view.last_hand?.seats.find((s) => s.seat === cut.seat);
    return down && !down.loose.length ? 2 : 1;
  },
} satisfies GameCheers<ChinchonBeat>;
