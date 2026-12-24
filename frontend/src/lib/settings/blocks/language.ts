import LanguageSettings from "$lib/components/LanguageSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 40,
  title: "settings.language",
  component: LanguageSettings,
} satisfies SettingsBlock;
