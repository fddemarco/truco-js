/**
 * Conga's bots at the table, by level, each seeing what its seat may know (chinchón's `Obs`).
 *
 * - `easy`: chinchón's, but half of the time it throws any loose card, even if it could cut.
 * - `normal`: chinchón's.
 * - `hard`: chinchón's `heur` with the weights that the lab tuned (`heur-tuned-1`), checked at
 *   conga against the other levels. It takes no chance.
 */
import { LEVELS as CHINCHON, build, type LevelBot } from "../../chinchon/bots/bots.ts";
import { arrange, order } from "../../chinchon/sim/melds.ts";

const easy: LevelBot = {
  name: "easy",
  decide(o, dice) {
    const chosen = CHINCHON.easy.decide(o, dice);
    if (o.legal[chosen].kind === "draw" || dice.next() < 0.5) return chosen;
    const thrown = (card: number) =>
      o.legal.findIndex((m) => m.kind === "discard" && m.card === card);
    const loose = arrange(o.hand, order(o.config.deck)).loose.filter((c) => thrown(c) >= 0);
    return loose.length ? thrown(loose[dice.int(loose.length)]) : chosen;
  },
};

const params = { outs: 0.206, late: 2.994, take: 6, feed: 3.731, pair: 0.951, hold: 0 };

export const LEVELS: Record<"easy" | "normal" | "hard", LevelBot> = {
  easy,
  normal: CHINCHON.normal,
  hard: build({ family: "heur", name: "hard", params }) as LevelBot,
};
