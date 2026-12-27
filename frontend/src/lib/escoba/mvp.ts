/** Who gets the victory scene ($lib/victory/mvp). */
import type { EscobaView } from "$lib/escoba/types";
import { ofTeam, type GameMvp } from "$lib/victory/mvp";

export default ((view) => ofTeam(view.seats, view.winner)) satisfies GameMvp<EscobaView>;
