/** Who gets the victory scene ($lib/victory/mvp): the one left or, without eliminación, whoever
 *  has the fewest letters. Nobody if several do. */
import type { ChanchoView } from "$lib/chancho/types";
import { most, only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => {
  if (view.eliminacion) return only(view.winner);
  const seats = view.seats.map((s) => s.seat);
  const best = most(seats, (seat) => -view.seats[seat].letters);
  return best.length === 1 ? best : [];
}) satisfies GameMvp<ChanchoView>;
