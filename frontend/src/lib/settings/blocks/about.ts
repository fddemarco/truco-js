import AboutSettings from "$lib/components/AboutSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 90,
  title: "settings.about",
  component: AboutSettings,
  shown: ({ table }) => !table, // its link leaves the table
} satisfies SettingsBlock;
