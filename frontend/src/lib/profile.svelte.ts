/**
 * The player on this device: name, character, sound, keys, key hints, timing and
 * new-game scoring, kept in localStorage.
 * Storage can be missing or blocked (private mode): the profile then lives for the session.
 */
import { CHARACTERS, readCharacter, type Character } from "$lib/avatar/avatar";
import {
  COMMANDS,
  DEFAULT_PRESET,
  KEY_PRESETS,
  resolveBindings,
  type Bindings,
  type KeyChoice,
} from "$lib/keys";
import { DEFAULT_TIMING, onRange, TIMING_RANGES, type Timing } from "$lib/animation";
import { DEFAULT_SCORING, parseScoring, type ScoringPrefs } from "$lib/scoring";
import { ALTERNATIVES, type Alternative } from "$lib/senas/gestures";
import { CARD_SIZES, parseCardScale } from "$lib/playedCards";

/** The most letters a new username has: it fits under a face at every table. */
export const USERNAME_MAX = 15;

export interface Profile {
  /** The username. One from before `USERNAME_MAX` may be longer. */
  name: string;
  /** How many times it was changed for fósforos, which sets the next price ($lib/profile/username). */
  renames: number;
  character: Character;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  /** Ignitro's words burst over the table after a great play ($lib/cheers). On by default. */
  cheers: boolean;
  /** The MVP's scene plays when a game ends ($lib/victory). On by default. */
  victories: boolean;
  /** Key bindings: a preset, or "custom" with `customKeys`. */
  keys: KeyChoice;
  customKeys: Partial<Bindings>;
  /**
   * The keys on the table's cards, cantos and señas (a computer): Tab at the table shows or
   * hides them. On by default. Cards and cantos act at once: the older `confirm` (hold to
   * confirm or one touch) and `controls` (keyboard or mouse first) are dropped.
   */
  keyHints: boolean;
  /**
   * How fast the table plays out: the animations' speed (new games also deal sooner), how long
   * cantos and señas stay on screen (see $lib/animation). The older `speed` and `speeds` (one
   * speed for everything, then one per table size) are dropped: the defaults apply.
   */
  timing: Timing;
  /** New games start with this partido length and canto points (the setup's Puntos tab). */
  scoring: ScoringPrefs;
  /** Opt-in: say cantos aloud (hold the mic button at the table). Off by default. */
  voice: boolean;
  /**
   * Opt-in: make señas with the face. It only puts a camera button at the table: the camera
   * itself starts off in every game until that button is pressed. Off by default.
   */
  camera: boolean;
  /** An easier face for a seña the camera reads badly (input only; the table shows the official one). */
  cameraGestures: CameraGestures;
  /**
   * Opt-in: in strict pica-pica the champion bot whispers, as an aside, what it would play on
   * the player's turn (assisted mode's casual style). Off by default; new games take it.
   */
  whispers: boolean;
  /** Opt-in: at a truco table on this device, playing for every partner too. */
  wholeTeam: boolean;
  /**
   * How big the played cards are on the felt: 1 is the biggest the table draws
   * ("Grande", the default), down to 0.5 in steps of 0.05 ($lib/playedCards).
   */
  cardScale: number;
  /** How the games look: wood and felt, a theme, or the card games' arcade ($lib/look). */
  look: Look;
  /** Which songs play, and how ($lib/songs, $lib/audio). */
  playlist: PlaylistPrefs;
}

export interface PlaylistPrefs {
  /** The playlist chosen for the whole app ($lib/songs); null: each game plays its own. */
  pick: string | null;
  /** The files of the songs turned off: what isn't here is on, new songs too. */
  off: string[];
  shuffle: boolean;
  /** The song that is playing starts again when it ends. */
  repeat: boolean;
}

export const LOOKS = ["classic", "bodegon", "cancha", "pizarra", "neon", "arcade"] as const;
export type Look = (typeof LOOKS)[number];

/** The señas the camera reads badly with their official face: each may take an alternative. */
export const HARD_SENAS = ["sena_05", "sena_12"] as const;
export type HardSena = (typeof HARD_SENAS)[number];
export type CameraGestures = Partial<Record<HardSena, Alternative>>;

const KEY = "profile";
export const DEFAULT_PROFILE: Profile = {
  name: "",
  renames: 0,
  character: CHARACTERS[0],
  musicVolume: 0.4,
  sfxVolume: 0.8,
  muted: false,
  cheers: true,
  victories: true,
  keys: DEFAULT_PRESET,
  customKeys: {},
  keyHints: true,
  timing: DEFAULT_TIMING,
  scoring: DEFAULT_SCORING,
  voice: false,
  camera: false,
  cameraGestures: {},
  whispers: false,
  wholeTeam: false,
  cardScale: CARD_SIZES.big,
  look: "classic",
  playlist: { pick: null, off: [], shuffle: false, repeat: false },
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
    renames:
      Number.isSafeInteger(data.renames) && Number(data.renames) > 0 ? Number(data.renames) : 0,
    character: readCharacter(data.character) ?? DEFAULT_PROFILE.character,
    musicVolume: clamp(data.musicVolume, DEFAULT_PROFILE.musicVolume),
    sfxVolume: clamp(data.sfxVolume, DEFAULT_PROFILE.sfxVolume),
    muted: typeof data.muted === "boolean" ? data.muted : DEFAULT_PROFILE.muted,
    cheers: data.cheers !== false,
    victories: data.victories !== false,
    keys:
      data.keys === "custom" || (KEY_PRESETS as readonly unknown[]).includes(data.keys)
        ? (data.keys as KeyChoice)
        : DEFAULT_PROFILE.keys,
    customKeys: parseKeys(data.customKeys),
    keyHints: data.keyHints !== false,
    timing: parseTiming(data.timing),
    scoring: parseScoring(data.scoring),
    voice: data.voice === true,
    camera: data.camera === true,
    cameraGestures: parseGestures(data.cameraGestures),
    whispers: data.whispers === true,
    wholeTeam: data.wholeTeam === true,
    cardScale: parseCardScale(data.cardScale),
    look: (LOOKS as readonly unknown[]).includes(data.look)
      ? (data.look as Look)
      : DEFAULT_PROFILE.look,
    playlist: parsePlaylist(data.playlist),
  };
}

function parsePlaylist(raw: unknown): PlaylistPrefs {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const off = Array.isArray(data.off) ? data.off : [];
  return {
    pick: typeof data.pick === "string" && data.pick.length <= 40 ? data.pick : null,
    off: [...new Set(off.filter((f): f is string => typeof f === "string" && f.length <= 80))],
    shuffle: data.shuffle === true,
    repeat: data.repeat === true,
  };
}

function parseTiming(raw: unknown): Timing {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const timing = { ...DEFAULT_TIMING };
  for (const key of Object.keys(TIMING_RANGES) as (keyof Timing)[]) {
    timing[key] = onRange(data[key], TIMING_RANGES[key], DEFAULT_TIMING[key]);
  }
  return timing;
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
