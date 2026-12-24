import LookSettings from "$lib/components/LookSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "look",
  order: 10,
  title: "settings.look",
  component: LookSettings,
} satisfies SettingsBlock;
