/**
 * The player on this device: name, character, sound, keys, how moves are confirmed, game speed and
 * new-game scoring, kept in localStorage.
 * Storage can be missing or blocked (private mode): the profile then lives for the session.
 */
import { CHARACTERS, isCharacter, type Character } from "$lib/avatar/avatar";
import {
  COMMANDS,
  DEFAULT_PRESET,
  KEY_PRESETS,
  resolveBindings,
  type Bindings,
  type KeyChoice,
} from "$lib/keys";
import { DEFAULT_CONFIRM, isConfirmMode, type ConfirmMode } from "$lib/controls";
import {
  DEFAULT_SPEEDS,
  TABLE_SIZES,
  isSpeed,
  tableSize,
  type Speed,
  type TableSize,
} from "$lib/animation";
import { DEFAULT_SCORING, parseScoring, type ScoringPrefs } from "$lib/scoring";
import { isCameraWhen, type CameraWhen } from "$lib/inputs";
import { ALTERNATIVES, type Alternative } from "$lib/senas/gestures";
import { CARD_SIZES, parseCardScale } from "$lib/playedCards";

export interface Profile {
  name: string;
  character: Character;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  /** Key bindings: a preset, or "custom" with `customKeys`. */
  keys: KeyChoice;
  customKeys: Partial<Bindings>;
  /**
   * How a move is confirmed, on every device: held until it fills ("hold") or at the first
   * press ("tap"). The `controls` scheme of older profiles (keyboard or mouse first) is dropped:
   * the table has one layout per device.
   */
  confirm: ConfirmMode;
  /**
   * How fast moves play out at the table, by table size; new games also deal sooner (see
   * $lib/animation). The single `speed` of older profiles is dropped: the defaults by size apply.
   */
  speeds: Record<TableSize, Speed>;
  /** New games start with this partido length and canto points (the setup's Puntos tab). */
  scoring: ScoringPrefs;
  /** Opt-in: say cantos aloud (hold the mic button at the table). Off by default. */
  voice: boolean;
  /**
   * Opt-in: make señas with the face. It only puts a camera button at the table: the camera
   * itself starts off in every game until that button is pressed. Off by default.
   */
  camera: boolean;
  /** Once switched on at a table, the camera reads during the player's turn or the whole game. */
  cameraWhen: CameraWhen;
  /** An easier face for a seña the camera reads badly (input only; the table shows the official one). */
  cameraGestures: CameraGestures;
  /**
   * Opt-in: in strict pica-pica the champion bot whispers, as an aside, what it would play on
   * the player's turn (assisted mode's casual style). Off by default; new games take it.
   */
  whispers: boolean;
  /**
   * How big the played cards are on the felt: 1 is the table's own size ("Pequeño"), up to 2 in
   * steps of 0.05, as far as the felt has room ($lib/playedCards).
   */
  cardScale: number;
}

/** The señas the camera reads badly with their official face: each may take an alternative. */
export const HARD_SENAS = ["sena_05", "sena_12"] as const;
export type HardSena = (typeof HARD_SENAS)[number];
export type CameraGestures = Partial<Record<HardSena, Alternative>>;

const KEY = "profile";
export const DEFAULT_PROFILE: Profile = {
  name: "",
  character: CHARACTERS[0],
  musicVolume: 0.4,
  sfxVolume: 0.8,
  muted: false,
  keys: DEFAULT_PRESET,
  customKeys: {},
  confirm: DEFAULT_CONFIRM,
  speeds: DEFAULT_SPEEDS,
  scoring: DEFAULT_SCORING,
  voice: false,
  camera: false,
  cameraWhen: "turn",
  cameraGestures: {},
  whispers: false,
  cardScale: CARD_SIZES.small,
};

const clamp = (n: unknown, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;

/** A profile from untrusted stored data: anything invalid falls back to the default. */
export function parseProfile(raw: string | null): Profile {
  let data: Record<string, unknown> = {};
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") data = parsed;
  } catch {
    // corrupt: start over
  }
  return {
    name: typeof data.name === "string" ? data.name.trim().slice(0, 40) : "",
    character: isCharacter(data.character) ? data.character : DEFAULT_PROFILE.character,
    musicVolume: clamp(data.musicVolume, DEFAULT_PROFILE.musicVolume),
    sfxVolume: clamp(data.sfxVolume, DEFAULT_PROFILE.sfxVolume),
    muted: typeof data.muted === "boolean" ? data.muted : DEFAULT_PROFILE.muted,
    keys:
      data.keys === "custom" || (KEY_PRESETS as readonly unknown[]).includes(data.keys)
        ? (data.keys as KeyChoice)
        : DEFAULT_PROFILE.keys,
    customKeys: parseKeys(data.customKeys),
    confirm: isConfirmMode(data.confirm) ? data.confirm : DEFAULT_PROFILE.confirm,
    speeds: parseSpeeds(data.speeds),
    scoring: parseScoring(data.scoring),
    voice: data.voice === true,
    camera: data.camera === true,
    cameraWhen: isCameraWhen(data.cameraWhen) ? data.cameraWhen : DEFAULT_PROFILE.cameraWhen,
    cameraGestures: parseGestures(data.cameraGestures),
    whispers: data.whispers === true,
    cardScale: parseCardScale(data.cardScale),
  };
}

function parseSpeeds(raw: unknown): Record<TableSize, Speed> {
  const speeds = { ...DEFAULT_SPEEDS };
  if (!raw || typeof raw !== "object") return speeds;
  for (const size of TABLE_SIZES) {
    const s = (raw as Record<string, unknown>)[size];
    if (isSpeed(s)) speeds[size] = s;
  }
  return speeds;
}

/** The game speed for a table of `players` (2, 4 or 6). */
export function speedFor(players: number): Speed {
  return profile.speeds[tableSize(players)];
}

function parseGestures(raw: unknown): CameraGestures {
  if (!raw || typeof raw !== "object") return {};
  const out: CameraGestures = {};
  for (const s of HARD_SENAS) {
    const g = (raw as Record<string, unknown>)[s];
    if ((ALTERNATIVES as readonly unknown[]).includes(g)) out[s] = g as Alternative;
  }
  return out;
}

function parseKeys(raw: unknown): Partial<Bindings> {
  if (!raw || typeof raw !== "object") return {};
  const keys: Partial<Bindings> = {};
  for (const c of COMMANDS) {
    const code = (raw as Record<string, unknown>)[c];
    if (typeof code === "string" && code.length <= 32) keys[c] = code;
  }
  return keys;
}

function load(): Profile {
  try {
    return parseProfile(localStorage.getItem(KEY));
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export const profile = $state<Profile>(load());

/** The key bindings in use. */
export function bindings(): Bindings {
  return resolveBindings(profile.keys, profile.customKeys);
}

/** Change some fields and persist them. */
export function updateProfile(changes: Partial<Profile>): void {
  Object.assign(profile, parseProfile(JSON.stringify({ ...profile, ...changes })));
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // not persisted; fine for this session
  }
}
