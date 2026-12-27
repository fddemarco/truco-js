/** Who gets the victory scene ($lib/victory/mvp): on a tie, nobody. */
import type { DamasView } from "$lib/damas/types";
import type { GameMvp } from "$lib/victory/mvp";

export default (({ winners }) =>
  winners?.length === 1 ? winners : []) satisfies GameMvp<DamasView>;
