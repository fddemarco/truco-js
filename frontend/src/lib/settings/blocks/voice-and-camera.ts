import VoiceCameraSettings from "$lib/components/VoiceCameraSettings.svelte";
import { flags } from "$lib/flags";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "controls",
  order: 10,
  title: "settings.inputs",
  component: VoiceCameraSettings,
  only: "truco",
  // Their models are downloaded and they ask for the microphone and the camera: not in the app yet.
  shown: () => flags.voiceAndCamera,
} satisfies SettingsBlock;
