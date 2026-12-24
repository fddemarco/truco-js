import CheersSettings from "$lib/components/CheersSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 20,
  title: "settings.greatPlays",
  component: CheersSettings,
} satisfies SettingsBlock;
