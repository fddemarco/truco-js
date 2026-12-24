<script lang="ts">
  import { untrack } from "svelte";
  import PanelDialog from "$lib/components/PanelDialog.svelte";
  import { t } from "$lib/i18n.svelte";
  import { settingsTab, type SettingsTab } from "./settings";
  import SettingsMenu from "./SettingsMenu.svelte";

  /** The settings over a game's table: those that game has, without leaving it. */
  interface Props {
    game: string | null;
    tab?: SettingsTab;
    onClose: () => void;
  }
  let { game, tab: first = settingsTab(null), onClose }: Props = $props();
  let tab = $state(untrack(() => first));
</script>

<PanelDialog title={t("nav.settings")} tall {onClose}>
  <SettingsMenu place={{ game, table: true }} {tab} onTab={(id) => (tab = id)} />
</PanelDialog>
