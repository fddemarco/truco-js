/** Who gets the victory scene ($lib/victory/mvp). */
import type { ChinchonView } from "$lib/chinchon/types";
import { only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => only(view.winner)) satisfies GameMvp<ChinchonView>;
