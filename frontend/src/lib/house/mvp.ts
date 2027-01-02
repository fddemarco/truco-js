/** Who gets the victory scene ($lib/victory/mvp). */
import type { HouseView } from "$lib/house/types";
import { only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => only(view.winner)) satisfies GameMvp<HouseView>;
