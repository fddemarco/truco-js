/** Who gets the victory scene ($lib/victory/mvp): of the team that won, whoever won it the most. */
import type { GameView } from "$lib/api/client";
import { most, ofTeam, type GameMvp } from "$lib/victory/mvp";

export default ((view) => {
  const team = ofTeam(view.seats, view.result?.winner);
  // The rondas won with their card, and the envidos with their tanto, which are fewer and are
  // worth two points at least.
  const won = new Map(view.player_stats.map((p) => [p.seat, p.rondas + 2 * p.envidos]));
  return most(team, (seat) => won.get(seat) ?? 0);
}) satisfies GameMvp<GameView>;
