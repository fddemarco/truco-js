import SpeedSettings from "$lib/components/SpeedSettings.svelte";
import { GAMES } from "$lib/games";
import { timingDefaults } from "$lib/settings/timing";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 10,
  title: "settings.speed",
  component: SpeedSettings,
  props: { of: ["animations"] },
  shown: ({ game }) => GAMES.find((g) => g.id === game)?.paced !== false,
  defaults: timingDefaults("animations"),
} satisfies SettingsBlock;
