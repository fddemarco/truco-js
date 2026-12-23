/**
 * How the settings are split into pages: a hub of rows (each with a one-line summary of its
 * current value) that open one page each, so the detail is there only for whoever goes looking.
 */
import { timingLabel } from "$lib/animation";
import { CHARACTER_NAMES } from "$lib/avatar/avatar";
import type { MessageKey } from "$lib/i18n.svelte";
import type { IconName } from "$lib/icons";
import { cardSizeOf } from "$lib/playedCards";
import type { Profile } from "$lib/profile.svelte";
import { theme } from "$lib/theme.svelte";

export const SETTINGS_SECTIONS = [
  "profile",
  "controls",
  "inputs",
  "speed",
  "look",
  "cards",
  "sound",
  "language",
  "theme",
  "howto",
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export const SETTINGS_ICONS: Record<SettingsSection, IconName> = {
  profile: "user",
  controls: "controls",
  inputs: "mic",
  speed: "speed",
  look: "brush",
  cards: "cards",
  sound: "sound",
  language: "language",
  theme: "moon",
  howto: "help",
};

/** The hub, in groups. */
export const SETTINGS_GROUPS: { title: MessageKey; sections: SettingsSection[] }[] = [
  { title: "settings.group.you", sections: ["profile"] },
  {
    title: "settings.group.game",
    sections: ["look", "theme", "controls", "inputs", "speed", "cards", "sound", "language"],
  },
  { title: "settings.group.help", sections: ["howto"] },
];

export function isSettingsSection(s: unknown): s is SettingsSection {
  return SETTINGS_SECTIONS.includes(s as SettingsSection);
}

/** The old `/settings?tab=` links, by tab. */
export function legacySettingsTab(tab: string | null): SettingsSection | null {
  if (tab === "keys") return "controls";
  return isSettingsSection(tab) ? tab : null;
}

const LANGUAGE_NAMES = { es: "Español", en: "English" } as const;

/** The one line under each row of the hub: what it is set to now. */
export function settingsSummary(
  section: SettingsSection,
  profile: Profile,
  locale: keyof typeof LANGUAGE_NAMES,
  t: (key: MessageKey, params?: Record<string, string | number>) => string,
): string {
  switch (section) {
    case "profile":
      return [profile.name, CHARACTER_NAMES[profile.character]].filter(Boolean).join(" · ");
    case "controls":
      return t("settings.controlsSummary", {
        keys: t(`keys.preset.${profile.keys}` as MessageKey),
      });
    case "inputs":
      return t("settings.inputsSummary", {
        voice: t(profile.voice ? "inputs.on" : "inputs.off"),
        camera: t(profile.camera ? "inputs.on" : "inputs.off"),
      });
    case "speed":
      return t("speed.summary", {
        animations: timingLabel("animations", profile.timing.animations, locale),
        cantos: timingLabel("cantoMs", profile.timing.cantoMs, locale),
        senas: timingLabel("senaMs", profile.timing.senaMs, locale),
      });
    case "look":
      return t(`look.${profile.look}`);
    case "cards": {
      const size = cardSizeOf(profile.cardScale);
      const percent = `${Math.round(profile.cardScale * 100)}%`;
      return size ? `${t(`cards.${size}` as MessageKey)} · ${percent}` : percent;
    }
    case "sound":
      return profile.muted
        ? t("settings.muted")
        : t("settings.soundSummary", {
            music: Math.round(profile.musicVolume * 100),
            sfx: Math.round(profile.sfxVolume * 100),
          });
    case "language":
      return LANGUAGE_NAMES[locale];
    case "theme":
      return t(`theme.${theme.choice}`);
    case "howto":
      return t("settings.howtoHint");
  }
}
