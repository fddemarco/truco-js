import KeyBindings from "$lib/components/KeyBindings.svelte";
import { appScreen } from "$lib/screen.svelte";
import { profileDefaults, type SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "controls",
  order: 30,
  title: "settings.controls.keyboard",
  component: KeyBindings,
  only: "truco",
  shown: () => appScreen.keys,
  defaults: profileDefaults("keys"),
} satisfies SettingsBlock;
