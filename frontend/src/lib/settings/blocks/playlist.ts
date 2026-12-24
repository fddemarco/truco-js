import PlaylistSettings from "$lib/components/PlaylistSettings.svelte";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "music",
  order: 10,
  title: "settings.playlist",
  component: PlaylistSettings,
} satisfies SettingsBlock;
