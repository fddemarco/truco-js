/** Who gets the victory scene ($lib/victory/mvp). */
import type { CasitaView } from "$lib/casita/types";
import { only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => only(view.winner)) satisfies GameMvp<CasitaView>;
