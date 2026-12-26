/** Who gets the victory scene ($lib/victory/mvp). */
import type { LudoView } from "$lib/ludo/types";
import { only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => only(view.winner)) satisfies GameMvp<LudoView>;
