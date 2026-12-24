import KeyBindings from "$lib/components/KeyBindings.svelte";
import { profileDefaults, type SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "controls",
  order: 30,
  title: "settings.controls.keyboard",
  component: KeyBindings,
  only: "truco",
  defaults: profileDefaults("keys"),
} satisfies SettingsBlock;
