/** Truco on this device, with its engine in TypeScript (`engine/`). */
import type { Schemas } from "$lib/api/client";
import type { Call, OfflineGame } from "$lib/local/game/tables";
import { act } from "./engine/actions.ts";
import { PRESETS } from "./engine/bots.ts";
import { scoringInfo } from "./engine/scoring.ts";
import type { TrucoTable } from "./engine/session";
import { createTable } from "./engine/setup.ts";

export default {
  id: "truco",
  path: "games", // it was here before the others, and its routes are the shared ones
  create: createTable,
  moves: {
    "POST /act": (game, { token, body }: Call<Schemas["ActRequest"]>) =>
      game.act(
        token,
        { ...act(body.action.kind), ...body.action },
        body.look ?? null,
        body.since ?? null,
      ),
    "POST /signal": (game, { token, body }: Call<Schemas["SignalRequest"]>) => {
      const { signal, spot, duration_ms, target = null, look = null, since = null } = body;
      return game.signal(token, { signal, spot, duration_ms, target }, look, since);
    },
    "GET /bot": (game, { token }) => game.botState(token),
    "POST /bot": (game, { token, body }: Call<Schemas["BotMove"]>) =>
      game.botAct(token, body.action, body.then ?? []),
  },
  reads: {
    "/api/bots/presets": () => PRESETS,
    "/api/games/scoring": scoringInfo,
  },
} satisfies OfflineGame<TrucoTable>;
