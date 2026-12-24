import SpeedSettings from "$lib/components/SpeedSettings.svelte";
import { timingDefaults } from "$lib/settings/timing";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 30,
  title: "settings.said",
  component: SpeedSettings,
  props: { of: ["cantoMs", "senaMs"] },
  only: "truco",
  defaults: timingDefaults("cantoMs", "senaMs"),
} satisfies SettingsBlock;
