/** Who gets the victory scene ($lib/victory/mvp): on a tie, nobody. */
import type { GeneralaView } from "$lib/generala/types";
import type { GameMvp } from "$lib/victory/mvp";

export default (({ winners }) =>
  winners?.length === 1 ? winners : []) satisfies GameMvp<GeneralaView>;
