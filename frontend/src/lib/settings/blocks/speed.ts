import SpeedSettings from "$lib/components/SpeedSettings.svelte";
import { timingDefaults } from "$lib/settings/timing";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 10,
  title: "settings.speed",
  component: SpeedSettings,
  props: { of: ["animations"] },
  defaults: timingDefaults("animations"),
} satisfies SettingsBlock;
