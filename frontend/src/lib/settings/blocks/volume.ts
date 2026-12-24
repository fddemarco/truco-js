import SoundSettings from "$lib/components/SoundSettings.svelte";
import { profileDefaults, type SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "sound",
  order: 10,
  title: "settings.volume",
  component: SoundSettings,
  defaults: profileDefaults("musicVolume", "sfxVolume", "muted"),
} satisfies SettingsBlock;
