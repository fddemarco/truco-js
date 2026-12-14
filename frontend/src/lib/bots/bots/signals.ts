/**
 * What the rival's cantos say: a short code of the rival's truco and envido moves so far in
 * the mano, for the v2 win-chance tables. Truco: `t<highest level they sang>` plus `a` when
 * they accepted a truco. Envido: `e<their last envido call: E, R, F or ->` plus `a` when they
 * accepted one.
 */

import * as A from "../sim/actions.ts";
import type { Duel } from "../sim/duel.ts";

const CALL = "ERF";

export function rivalSignals(d: Duel, seat: number): { truco: string; envido: string } {
  const r = 1 - seat;
  let trucoLevel = 0;
  let trucoAccepted = false;
  let envidoCall = "-";
  let envidoAccepted = false;
  let envidoPending = false;
  for (let i = 0; i < d.logLen; i++) {
    const entry = d.log[i];
    const who = entry >> 6;
    const a = entry & 63;
    if (a >= A.ENVIDO && a <= A.FALTA_ENVIDO) {
      envidoPending = true;
      if (who === r) envidoCall = CALL[a - A.ENVIDO];
    } else if (a >= A.TRUCO && a <= A.VALE_CUATRO) {
      if (who === r) trucoLevel = a - A.TRUCO + 1;
    } else if (a === A.QUIERO || a === A.NO_QUIERO) {
      // An answer goes to a pending envido first (11.11, 13.6).
      const toEnvido = envidoPending;
      envidoPending = false;
      if (who === r && a === A.QUIERO) {
        if (toEnvido) envidoAccepted = true;
        else trucoAccepted = true;
      }
    } else if (a < A.ENVIDO) envidoPending = false;
  }
  return {
    truco: `t${trucoLevel}${trucoAccepted ? "a" : ""}`,
    envido: `e${envidoCall}${envidoAccepted ? "a" : ""}`,
  };
}
