import createClient from "openapi-fetch";
import { isLocalRequest, localTable } from "$lib/local/server";
import { log, requestId } from "$lib/log";
import type { components, paths } from "./schema";

/**
 * Typed client for the FastAPI backend. Regenerate types with `make gen-api`. Offline games
 * (ids `local.…`) are answered in this browser by the same game code ($lib/local/server).
 */
export const api = createClient<paths>({ baseUrl: "", fetch: route });

/** Reads the offline table can answer too, when the server can't be reached. */
const OFFLINE_READS = new Set(["/api/bots/presets", "/api/games/scoring"]);

async function route(request: Request): Promise<Response> {
  if (isLocalRequest(request)) return localTable.fetch(request);
  const fallback = request.method === "GET" && OFFLINE_READS.has(new URL(request.url).pathname);
  // The body can be read once: keep a copy for the offline table.
  const copy = fallback ? request.clone() : null;
  try {
    return await globalThis.fetch(request);
  } catch (err) {
    if (copy) return localTable.fetch(copy);
    throw err;
  }
}

/** Send one request to this browser's offline table instead (e.g. to create a game there). */
export const offline = { fetch: (request: Request) => localTable.fetch(request) };

// Tracing: each call carries its own X-Request-ID, which the backend binds to every line it
// logs for the request, and the call is logged here with the same id.
const started = new WeakMap<Request, number>();
api.use({
  onRequest({ request }) {
    request.headers.set("X-Request-ID", requestId());
    started.set(request, performance.now());
    return request;
  },
  onResponse({ request, response }) {
    const fields = {
      method: request.method,
      path: new URL(request.url, "http://x").pathname,
      status: response.status,
      duration_ms: Math.round(performance.now() - (started.get(request) ?? performance.now())),
      request_id: request.headers.get("X-Request-ID"),
    };
    // Polling a game is constant: only its failures are worth more than debug.
    if (response.status >= 500) log.error("api.request", fields);
    else if (response.status >= 400) log.warn("api.request", fields);
    else if (request.method === "GET") log.debug("api.request", fields);
    else log.info("api.request", fields);
    return response;
  },
  onError({ request, error }) {
    log.error("api.network_error", {
      method: request.method,
      path: new URL(request.url, "http://x").pathname,
      request_id: request.headers.get("X-Request-ID"),
      message: error instanceof Error ? error.message : String(error),
    });
  },
});

export type Schemas = components["schemas"];

/** Pull a readable message out of a FastAPI error body. */
export function errorMessage(error: unknown): string {
  if (error && typeof error === "object" && "detail" in error) {
    const detail = (error as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((d) => d.msg ?? String(d)).join("; ");
  }
  return "Request failed";
}

export type BotSettings = Schemas["BotSettings"];
export type BotPreset = Schemas["BotPreset"];
export type Marker = Schemas["Marker"];

export type GameView = Schemas["GameView"];
/** One player's own numbers in the finished partido, for their tab of the end screen. */
export type PlayerSummary = Schemas["PlayerSummaryView"];
export type BotState = Schemas["BotState"];
export type GameAction = Schemas["ActionModel-Output"];
export type ActionKind = Schemas["ActionKind"];
export type SeatView = Schemas["SeatView"];
/** How a game ended before its rules ended it (any table game). */
export type EndView = Schemas["EndView"];
export type SeatSetup = Schemas["SeatSetup"];
export type GameOptions = Schemas["GameOptions"];
export type RoomView = Schemas["RoomView"];
/** What a room is set to: one game's options, told apart by `game`. */
export type RoomOptions = RoomView["options"];
export type RoomSeat = Schemas["RoomSeatView"];
export type RoomBot = Schemas["RoomBot"];
export type GameEvent = Schemas["EventView"];
export type StepView = Schemas["StepView"];
export type SenaView = Schemas["SenaView"];
export type CardModel = Schemas["CardModel-Output"];
export type RuleMode = Schemas["RuleMode"];
export type Format = Schemas["Format"];
export type ScoringInfo = Schemas["ScoringInfo"];
export type ChainInfo = Schemas["ChainInfo"];
export type ChainSetup = Schemas["ChainSetup"];
