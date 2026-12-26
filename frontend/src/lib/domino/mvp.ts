/** Who gets the victory scene ($lib/victory/mvp). */
import type { DominoView } from "$lib/domino/types";
import { ofTeam, type GameMvp } from "$lib/victory/mvp";

export default ((view) => {
  const team = ofTeam(view.seats, view.winner);
  // Between partners, who went out in the last hand.
  const out = team.filter((seat) => seat === view.last_hand?.out);
  return out.length ? out : team;
}) satisfies GameMvp<DominoView>;
