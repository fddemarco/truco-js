/** Who gets the victory scene ($lib/victory/mvp). */
import type { BurakoView } from "$lib/burako/types";
import { ofTeam, type GameMvp } from "$lib/victory/mvp";

export default ((view) => {
  const team = ofTeam(view.seats, view.winner);
  // Between partners, who closed the last hand.
  const closer = team.filter((seat) => seat === view.last_hand?.closer);
  return closer.length ? closer : team;
}) satisfies GameMvp<BurakoView>;
