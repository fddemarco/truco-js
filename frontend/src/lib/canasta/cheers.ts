/** How great canasta's plays are, for the words over the table ($lib/cheers). */
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import { total } from "./rules";
import table from "./scores.json";
import type { CanastaBeat } from "./session.svelte";

const DIRTY = 300;
const CLEAN = 500;
const CUT = 100;

/** What a move puts down: its cards (T1.3) and the bonuses it earns (T10). */
export default {
  level({ events }, ours) {
    let points = 0;
    for (const e of events) {
      if (!ours(e.seat)) continue;
      if (e.kind === "bajar") points += total(e.cards ?? []);
      if (e.kind === "canasta") points += e.clean ? CLEAN : DIRTY;
      if (e.kind === "cortar") points += e.hidden ? 2 * CUT : CUT;
    }
    return byPercentile(points, table);
  },
} satisfies GameCheers<CanastaBeat>;
