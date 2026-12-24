import { DEFAULT_TIMING, type Timing } from "$lib/animation";
import { profile, updateProfile } from "$lib/profile.svelte";
import type { SettingsBlock } from "./settings";

/** The `defaults` of a setting that holds some of the speeds: it leaves the others alone. */
export function timingDefaults(...of: (keyof Timing)[]): NonNullable<SettingsBlock["defaults"]> {
  return {
    changed: () => of.some((key) => profile.timing[key] !== DEFAULT_TIMING[key]),
    reset: () =>
      updateProfile({
        timing: {
          ...profile.timing,
          ...Object.fromEntries(of.map((key) => [key, DEFAULT_TIMING[key]])),
        },
      }),
  };
}
