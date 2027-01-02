/** How great escoba's plays are, for the words over the table ($lib/cheers). Measured in 480,000 plays
 * of the normal bots: 10% are an escoba or take the seven of coins, 3% an escoba of three cards or more
 * and 0.3% an escoba with the seven of coins. */
import type { GameCheers } from "$lib/cheers/grade";
import type { EscobaBeat } from "./session.svelte";
import { isSevenOfCoins } from "./types";

const MANY = 3;

export default {
  level({ events }, ours) {
    const play = events.find((e) => e.kind === "play" && e.cards?.length && ours(e.seat));
    if (!play) return 0;
    const lifted = [play.card!, ...play.cards!];
    const seven = lifted.some(isSevenOfCoins);
    if (!events.some((e) => e.kind === "escoba")) return seven ? 1 : 0;
    return seven ? 3 : lifted.length >= MANY ? 2 : 1;
  },
} satisfies GameCheers<EscobaBeat>;
