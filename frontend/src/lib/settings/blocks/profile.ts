import ProfileSettings from "$lib/components/ProfileSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "profile",
  order: 10,
  title: "settings.you",
  component: ProfileSettings,
  shown: ({ table }) => !table, // it is set before a game
} satisfies SettingsBlock;
