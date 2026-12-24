/** What a pet wears: other colours, a hat, or both. The shop sells them ($lib/shop/items). */
import type { Pet } from "./visits";

export interface Coat {
  /** What isn't said stays as it is. */
  colours?: {
    coat?: string;
    sheen?: string;
    /** The cat's: the moon on her back. */
    rim?: string;
    outline?: string;
    /** The cat's: her legs on the far side. */
    far?: string;
    muzzle?: string;
    /** The cat's: from the top of the iris to the bottom. */
    eyes?: [string, string, string];
  };
  /** Drawn on the head, which is centred on 0 0: the cat's ends at y -27, and the dog's at -44. */
  hat?: string;
}

/** Where a drawing puts the hat. */
export const HAT = "<!--hat-->";
/** Her own colours, as they are in her drawing. */
export const CAT_FUR = {
  coat: "#1d1a28", // blue-black
  sheen: "#37334a",
  rim: "#a9b4ea", // the moon behind her: light on her back, never all round
  outline: "#06050a",
  far: "#100e17",
  muzzle: "#272336",
  eyes: ["#6fb32f", "#b4ec55", "#e2ff9a"],
} as const;
/** And his. */
export const DOG_FUR = { coat: "#fffdf4", sheen: "#e9dcc3", outline: "#ad8f6b" } as const;
const FURS: Partial<Record<Pet, Record<string, string | readonly string[]>>> = {
  cat: CAT_FUR,
  dog: DOG_FUR,
};

/** The drawing in another coat. */
export function dress(who: Pet, drawing: string, coat: Coat | null): string {
  const own = FURS[who];
  const next = new Map<string, string>();
  for (const [part, colour] of Object.entries(coat?.colours ?? {})) {
    const was = own?.[part] ?? [];
    [was].flat().forEach((from, i) => from && next.set(from, [colour].flat()[i]));
  }
  // All at once: a new colour may be the old one of another part.
  const painted = next.size
    ? drawing.replace(new RegExp([...next.keys()].join("|"), "g"), (from) => next.get(from)!)
    : drawing;
  return painted.replaceAll(HAT, coat?.hat ?? "");
}
