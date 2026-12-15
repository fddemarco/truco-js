/**
 * Using a power from the table: the legal `usar_poder` moves (the server lists every one, each
 * a full choice of card, target, number and suit) are narrowed one question at a time, so a
 * player picks what the power needs and nothing more.
 */
import type { CardModel, GameAction } from "$lib/api/client";

export type Field = "target" | "card" | "number" | "suit";
export const FIELDS: Field[] = ["target", "card", "number", "suit"];

export type Choice = Partial<{ target: number; card: string; number: number; suit: string }>;

export const cardKey = (c: Pick<CardModel, "number" | "suit">) => `${c.number}-${c.suit}`;

export const isPower = (a: GameAction) => a.kind === "usar_poder";

/** The power moves, by power, in the order the server lists them. */
export function powersOf(actions: GameAction[]): Map<string, GameAction[]> {
  const out = new Map<string, GameAction[]>();
  for (const a of actions) {
    if (!isPower(a) || !a.power) continue;
    out.set(a.power, [...(out.get(a.power) ?? []), a]);
  }
  return out;
}

function valueOf(a: GameAction, field: Field): string | number | null {
  if (field === "card") return a.card ? cardKey(a.card) : null;
  return a[field] ?? null;
}

/** The moves that agree with what was picked so far. */
export function narrow(actions: GameAction[], chosen: Choice): GameAction[] {
  return actions.filter((a) =>
    FIELDS.every((f) => chosen[f] === undefined || valueOf(a, f) === chosen[f]),
  );
}

export type Step =
  { done: GameAction } | { field: Field; options: (string | number)[]; actions: GameAction[] };

/** The next question for a power, or the move once it is decided. */
export function nextStep(actions: GameAction[], chosen: Choice): Step | null {
  const left = narrow(actions, chosen);
  if (!left.length) return null;
  if (left.length === 1) return { done: left[0] };
  for (const field of FIELDS) {
    if (chosen[field] !== undefined) continue;
    const options = [...new Set(left.map((a) => valueOf(a, field)))].filter(
      (v): v is string | number => v !== null,
    );
    if (options.length > 1) return { field, options, actions: left };
  }
  return { done: left[0] };
}

/** "6-oro" back to a card. */
export function parseCard(key: string): { number: number; suit: string } {
  const [n, suit] = key.split("-");
  return { number: Number(n), suit };
}
