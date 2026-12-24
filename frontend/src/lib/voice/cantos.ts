/**
 * Voice cantos (experiment, `/lab/voz`): what a player may say for each move, the grammar a
 * recognizer is limited to, and the match from what it heard back to a move.
 *
 * The recognizer only gets the phrases for the moves that are legal right now, so it can only
 * answer with one of them or "[unk]". Each move has a few spellings: the canonical one, the
 * short forms people say at a table ("retruco" for "quiero retruco", "mazo"), and split forms
 * for words a small model may not have in its vocabulary ("en vido" for "envido").
 *
 * Pure: no audio, no DOM.
 */
import type { ActionKind } from "$lib/api/client";

/** The moves a player can say. Cards and señas are not spoken. */
export type VoiceKind = Extract<
  ActionKind,
  | "truco"
  | "retruco"
  | "vale_cuatro"
  | "envido"
  | "real_envido"
  | "falta_envido"
  | "flor"
  | "contraflor"
  | "contraflor_al_resto"
  | "quiero"
  | "no_quiero"
  | "son_buenas"
  | "me_voy_al_mazo"
  | "nos_vamos_al_mazo"
  | "declarar"
>;

/** Spellings per move, canonical first. `declarar` is said as a number (see NUMBER_WORDS). */
export const PHRASES: Record<Exclude<VoiceKind, "declarar">, string[]> = {
  truco: ["truco"],
  retruco: ["quiero retruco", "retruco", "re truco"],
  vale_cuatro: ["quiero vale cuatro", "vale cuatro"],
  envido: ["envido", "en vido", "embido"],
  real_envido: ["real envido", "real en vido", "real embido"],
  falta_envido: ["falta envido", "falta en vido", "falta embido", "falta"],
  flor: ["flor", "tengo flor"],
  contraflor: ["contraflor", "contra flor"],
  contraflor_al_resto: ["contraflor al resto", "contra flor al resto", "al resto"],
  quiero: ["quiero"],
  no_quiero: ["no quiero"],
  son_buenas: ["son buenas", "buenas"],
  me_voy_al_mazo: ["me voy al mazo", "me voy", "mazo", "al mazo"],
  nos_vamos_al_mazo: ["nos vamos al mazo", "nos vamos", "mazo", "al mazo"],
};

/** A tanto said aloud, 0 to 33 (envido with two cards of a suit tops at 33, 11.1). */
export const NUMBER_WORDS: string[] = [
  "cero",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
  "once",
  "doce",
  "trece",
  "catorce",
  "quince",
  "dieciséis",
  "diecisiete",
  "dieciocho",
  "diecinueve",
  "veinte",
  "veintiuno",
  "veintidós",
  "veintitrés",
  "veinticuatro",
  "veinticinco",
  "veintiséis",
  "veintisiete",
  "veintiocho",
  "veintinueve",
  "treinta",
  "treinta y uno",
  "treinta y dos",
  "treinta y tres",
];

/** What may be said now: move kinds, plus the numbers when declaring. */
export interface Legal {
  kinds: VoiceKind[];
  /** The numbers a player may declare (any 0–33 when declaring: a farol is allowed, 11.8). */
  numbers?: number[];
}

/** A move heard: the kind, the number for `declarar`, and how close the words were (0–1). */
export interface Heard {
  kind: VoiceKind;
  number?: number;
  phrase: string;
  score: number;
}

/** Lowercase, no accents, single spaces: "Veintitrés" and "veintitres" are the same. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zñ0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every phrase that stands for a legal move, with what it means. */
export function candidates(legal: Legal): Omit<Heard, "score">[] {
  const out: Omit<Heard, "score">[] = [];
  for (const kind of legal.kinds) {
    if (kind === "declarar") {
      for (const n of legal.numbers ?? []) {
        const word = NUMBER_WORDS[n];
        if (word) out.push({ kind, number: n, phrase: word });
      }
      continue;
    }
    for (const phrase of PHRASES[kind]) out.push({ kind, phrase });
  }
  return out;
}

/**
 * The recognizer's grammar: the legal phrases (accents kept, since model vocabularies have
 * them), each once, and "[unk]" so anything else is heard as unknown instead of forced onto
 * the nearest canto.
 */
export function grammarFor(legal: Legal): string[] {
  const phrases = new Set(candidates(legal).map((c) => c.phrase));
  return [...phrases, "[unk]"];
}

/** Edit distance between two strings (insertions, deletions, substitutions). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Letters that sound the same in Rioplatense Spanish spelled one way: "embido" ≈ "envido". */
export function phonetic(text: string): string {
  return normalize(text)
    .replace(/v/g, "b")
    .replace(/z|ce|ci/g, (m) => (m === "z" ? "s" : "s" + m[1]))
    .replace(/ll/g, "y")
    .replace(/h/g, "");
}

/** 1 for words that sound the same, falling to 0 as more letters differ. */
export function similarity(a: string, b: string): number {
  const x = phonetic(a);
  const y = phonetic(b);
  const longest = Math.max(x.length, y.length);
  return longest === 0 ? 0 : 1 - levenshtein(x, y) / longest;
}

/** Below this similarity nothing is matched: the player is shown the buttons instead. */
export const MIN_SCORE = 0.75;

/**
 * The legal move closest to what was heard, or null when nothing is close enough or two
 * different moves tie (e.g. "mazo" when both mazo moves are legal never happens in one seat,
 * but a tie between kinds is never guessed). "[unk]" and silence match nothing.
 */
export function matchCanto(text: string, legal: Legal, minScore = MIN_SCORE): Heard | null {
  const said = normalize(text.replace(/\[unk\]/g, " "));
  if (!said) return null;
  let best: Heard | null = null;
  let tie = false;
  for (const c of candidates(legal)) {
    const score = similarity(said, c.phrase);
    if (!best || score > best.score) {
      best = { ...c, score };
      tie = false;
    } else if (score === best.score && (c.kind !== best.kind || c.number !== best.number)) {
      tie = true;
    }
  }
  if (!best || tie || best.score < minScore) return null;
  return best;
}

/**
 * Moves that end or concede something: the table asks for a tap instead of acting on the
 * voice alone, since a misheard word must never throw a mano away.
 */
export const CONFIRM_KINDS: ReadonlySet<VoiceKind> = new Set([
  "me_voy_al_mazo",
  "nos_vamos_al_mazo",
  "no_quiero",
]);
