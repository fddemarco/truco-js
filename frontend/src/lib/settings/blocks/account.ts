import AccountSettings from "$lib/account/AccountSettings.svelte";
import { accountsHere } from "$lib/account/token";
import type { SettingsBlock } from "$lib/settings/settings";

export default {
  tab: "game",
  order: 5,
  title: "settings.account",
  component: AccountSettings,
  shown: ({ table }) => !table && accountsHere(),
} satisfies SettingsBlock;
