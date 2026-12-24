/** How great burako's plays are, for the words over the table ($lib/cheers). */
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import { total } from "./rules";
import table from "./scores.json";
import type { BurakoBeat } from "./session.svelte";

const IMPURE = 100;
const PURE = 200;
const CLOSE = 100;

/** What a move puts down: its tiles (U1.3) and the bonuses it earns (U10). */
export default {
  level({ events }, ours) {
    let points = 0;
    for (const e of events) {
      if (!ours(e.seat)) continue;
      if (e.kind === "bajar") points += total(e.cards ?? []);
      if (e.kind === "canasta") points += e.pure ? PURE : IMPURE;
      if (e.kind === "cerrar") points += CLOSE;
    }
    return byPercentile(points, table);
  },
} satisfies GameCheers<BurakoBeat>;
