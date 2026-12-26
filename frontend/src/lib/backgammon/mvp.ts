/** Who gets the victory scene ($lib/victory/mvp). */
import type { BackgammonView } from "$lib/backgammon/types";
import { only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => only(view.winner)) satisfies GameMvp<BackgammonView>;
