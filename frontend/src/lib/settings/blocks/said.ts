import SpeedSettings from "$lib/components/SpeedSettings.svelte";
import { timingDefaults } from "$lib/settings/timing";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 30,
  title: "settings.said",
  component: SpeedSettings,
  props: { of: ["callMs", "signalMs"] },
  only: "truco",
  defaults: timingDefaults("callMs", "signalMs"),
} satisfies SettingsBlock;
