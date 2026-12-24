import LookSettings from "$lib/components/LookSettings.svelte";
import { isCardGame } from "$lib/look/look.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "look",
  order: 10,
  title: "settings.look",
  component: LookSettings,
  shown: ({ game }) => !game || isCardGame(game),
} satisfies SettingsBlock;
