/** The Nash mixture (`@juegos/lab/ratings`) of a round robin saved in the notebook. */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { nashWeights as weights, type Ratings } from "@juegos/lab/ratings";

const NOTEBOOK = fileURLToPath(new URL("../notebook/", import.meta.url));

/** The Nash mixture over `names` from `notebook/<file>.json`, a round robin (bots missing there
 * get 0). */
export function nashWeights(names: string[], file = "ratings"): number[] {
  const r: Ratings = JSON.parse(readFileSync(`${NOTEBOOK}${file}.json`, "utf8"));
  return weights(r, names);
}
