import ControlScheme from "$lib/components/ControlScheme.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "controls",
  order: 20,
  title: "controls.touchTitle",
  component: ControlScheme,
  only: "truco",
} satisfies SettingsBlock;
