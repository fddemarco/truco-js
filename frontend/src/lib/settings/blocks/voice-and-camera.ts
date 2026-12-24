import VoiceCameraSettings from "$lib/components/VoiceCameraSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "controls",
  order: 10,
  title: "settings.inputs",
  component: VoiceCameraSettings,
  only: "truco",
} satisfies SettingsBlock;
