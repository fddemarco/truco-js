/** Who gets the victory scene ($lib/victory/mvp). */
import type { CanastaView } from "$lib/canasta/types";
import { ofTeam, type GameMvp } from "$lib/victory/mvp";

export default ((view) => {
  const team = ofTeam(view.seats, view.winner);
  // Between partners, who cut the last hand.
  const cutter = team.filter((seat) => seat === view.last_hand?.cutter);
  return cutter.length ? cutter : team;
}) satisfies GameMvp<CanastaView>;
