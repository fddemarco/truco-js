import VictoriesSettings from "$lib/components/VictoriesSettings.svelte";
import { flags } from "$lib/flags";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 21,
  title: "settings.endOfGame",
  component: VictoriesSettings,
  shown: () => flags.victories,
} satisfies SettingsBlock;
