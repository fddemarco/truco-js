/** Who gets the victory scene ($lib/victory/mvp). */
import type { PokerView } from "$lib/poker/types";
import { only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => only(view.winner)) satisfies GameMvp<PokerView>;
