import CardSizeSettings from "$lib/components/CardSizeSettings.svelte";
import { profileDefaults, type SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "look",
  order: 30,
  title: "settings.cards",
  component: CardSizeSettings,
  only: "truco",
  defaults: profileDefaults("cardScale"),
} satisfies SettingsBlock;
