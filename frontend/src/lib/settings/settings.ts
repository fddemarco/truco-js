/**
 * The settings menu, the same one at /settings and over every table (SettingsMenu.svelte):
 * a few tabs, and in each the settings that belong together.
 *
 * A setting places itself: a file in `blocks/` says its tab, its place there and what draws it.
 * Nothing lists them, so two settings added at once don't touch the same line. A tab with
 * nothing to show isn't there.
 */
import type { Component } from "svelte";
import type { MessageKey } from "$lib/i18n.svelte";
import type { IconName } from "$lib/icons";
import { DEFAULT_PROFILE, profile, updateProfile, type Profile } from "$lib/profile.svelte";

/** The tabs, in order: what people look for most is first. */
export const SETTINGS_TABS = [
  { id: "sound", title: "settings.sound", icon: "sound" },
  { id: "music", title: "settings.music", icon: "music" },
  { id: "look", title: "settings.tab.look", icon: "palette" },
  { id: "game", title: "settings.tab.game", icon: "cards" },
  { id: "controls", title: "settings.controls", icon: "controls" },
  { id: "profile", title: "settings.profile", icon: "user" },
] as const satisfies { id: string; title: MessageKey; icon: IconName }[];
export type SettingsTab = (typeof SETTINGS_TABS)[number]["id"];

export interface SettingsBlock {
  tab: SettingsTab;
  /** Its place in the tab, the lowest first. Leave gaps. */
  order: number;
  title: MessageKey;
  /** Draws the setting, without its title. It applies each change at once. */
  component: Component<any>;
  props?: Record<string, unknown>;
  /** The one game it is about, if any: the others, and the hub, don't show it. */
  only?: string;
  /** Whether a place offers it; without this, all do. */
  shown?: (place: SettingsPlace) => boolean;
  /** Back to how it came. Without this, the setting has no such button. */
  defaults?: { changed: () => boolean; reset: () => void };
}

/** The `defaults` of a setting kept in these fields of the profile. */
export function profileDefaults(
  ...fields: (keyof Profile)[]
): NonNullable<SettingsBlock["defaults"]> {
  return {
    changed: () => fields.some((f) => profile[f] !== DEFAULT_PROFILE[f]),
    reset: () => updateProfile(Object.fromEntries(fields.map((f) => [f, DEFAULT_PROFILE[f]]))),
  };
}

const BLOCKS = Object.values(
  import.meta.glob<SettingsBlock>("./blocks/*.ts", { eager: true, import: "default" }),
).sort((a, b) => a.order - b.order);

/**
 * Where the menu is open: over a table, or on its page. `game` is the table's, or the one whose
 * pages the player opened the settings from; null from the hub.
 */
export interface SettingsPlace {
  game: string | null;
  table: boolean;
}

const isAt = (b: SettingsBlock, place: SettingsPlace) =>
  (!b.only || b.only === place.game) && (b.shown?.(place) ?? true);

/** The tabs a place has, each with its settings. */
export function settingsAt(place: SettingsPlace) {
  const here = BLOCKS.filter((b) => isAt(b, place));
  return SETTINGS_TABS.map((tab) => ({
    ...tab,
    blocks: here.filter((b) => b.tab === tab.id),
  })).filter((tab) => tab.blocks.length);
}

/** Where the old settings pages (/settings/<section>, and before them ?tab=) are now. */
const MOVED: Record<string, SettingsTab> = {
  keys: "controls",
  inputs: "controls",
  speed: "game",
  language: "game",
  cards: "look",
  theme: "look",
};

/** The page's tab for the last part of its address; the first one for anything else. */
export function settingsTab(section: string | null | undefined): SettingsTab {
  const known = SETTINGS_TABS.find((tab) => tab.id === section)?.id;
  return known ?? MOVED[section ?? ""] ?? SETTINGS_TABS[0].id;
}
