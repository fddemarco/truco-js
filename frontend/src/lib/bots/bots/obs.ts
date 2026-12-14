/**
 * What one seat may know, and nothing else: the duel as that seat sees it. The rival's
 * unplayed cards are hidden (-1 in `d.dealt` and `d.hand`); everything said and played is
 * there. Bots only ever get an `Observation`, so they can't cheat, and a search bot fills
 * the hidden cards with a sample (`Duel.copyFrom` + its own deal) to play the mano out.
 */

import { MAX_LEGAL } from "../sim/actions.ts";
import { Duel } from "../sim/duel.ts";

export class Observation {
  /** The duel with the rival's hidden cards masked. Read it; never apply moves to it. */
  readonly d = new Duel();
  seat = 0;
  readonly legal = new Int8Array(MAX_LEGAL);
  nLegal = 0;

  get rival(): number {
    return 1 - this.seat;
  }

  /** My cards still in hand. */
  myCards(out: { [i: number]: number }): number {
    let n = 0;
    for (let i = this.seat * 3; i < this.seat * 3 + 3; i++) {
      if (this.d.hand[i] >= 0) out[n++] = this.d.hand[i];
    }
    return n;
  }

  myTanto(): number {
    return this.d.tantoOf(this.seat);
  }

  isLegal(action: number): boolean {
    for (let i = 0; i < this.nLegal; i++) if (this.legal[i] === action) return true;
    return false;
  }
}

/** Fills `obs` with what `seat` sees of `duel` (the seat to act). */
export function observe(duel: Duel, seat: number, obs: Observation): Observation {
  const d = obs.d.copyFrom(duel);
  obs.seat = seat;
  const r = 1 - seat;
  for (let i = r * 3; i < r * 3 + 3; i++) {
    d.hand[i] = -1;
    d.dealt[i] = -1;
  }
  // The rival's played cards are public: put them back in `dealt`, in play order.
  let k = r * 3;
  for (let i = 0; i < d.rondas * 2 + d.inRonda; i++) {
    if (d.playedBy[i] === r) d.dealt[k++] = d.played[i];
  }
  obs.nLegal = duel.legal(obs.legal);
  return obs;
}
