/** Who gets the victory scene ($lib/victory/mvp): of the team that won, whoever won it the most. */
import type { GameView } from "$lib/api/client";
import { most, ofTeam, only, type GameMvp } from "$lib/victory/mvp";

export default ((view) => {
  // The one that the results name: who brought in the most points (backend/app/games/stats.py).
  const mvp = view.stats.find((f) => f.key === "mvp");
  if (mvp) return only(mvp.seat);
  // A partido saved before the points were counted: the rondas won with their card, and the
  // envidos with their tanto, which are fewer and are worth two points at least.
  const team = ofTeam(view.seats, view.result?.winner);
  const won = new Map(view.player_stats.map((p) => [p.seat, p.rondas + 2 * p.envidos]));
  return most(team, (seat) => won.get(seat) ?? 0);
}) satisfies GameMvp<GameView>;
