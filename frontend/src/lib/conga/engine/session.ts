/** A conga match at the table: chinchón's table with conga's match (`game.ts`) and bots. */
import { ChinchonTable } from "../../chinchon/engine/session.ts";
import type { ChinchonView } from "../../chinchon/types";
import { saved } from "../../local/game/saved.ts";
import { LEVELS } from "./bots.ts";
import { CongaHand, CongaMatch } from "./game.ts";

export class CongaTable extends ChinchonTable {
  readonly game = "conga";

  get levels() {
    return LEVELS;
  }

  protected buildView(me: number | null, look: number | null, now: number): ChinchonView {
    const view = super.buildView(me, look, now);
    const { hand } = this.match;
    if (!(hand instanceof CongaHand) || me === null || !view.moves?.length) return view;
    if (hand.opening) view.drawn = null; // the eighth card was dealt, not drawn (K3.2)
    view.cut_blocked = hand.noCut(me);
    return view;
  }
}

saved("conga.table", CongaTable);
saved("conga.match", CongaMatch);
saved("conga.hand", CongaHand);
