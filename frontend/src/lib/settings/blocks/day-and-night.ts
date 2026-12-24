import ThemeSettings from "$lib/components/ThemeSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "look",
  order: 20,
  title: "settings.theme",
  component: ThemeSettings,
  atTable: () => false, // a table is always dark
} satisfies SettingsBlock;
