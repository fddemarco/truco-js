<script lang="ts">
  import MenuList from "$lib/components/MenuList.svelte";
  import MenuRow from "$lib/components/MenuRow.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t } from "$lib/i18n.svelte";

  // Experiments that run in this browser only and aren't part of the game yet.
</script>

<div class="mx-auto max-w-2xl space-y-6">
  <PageHeader title={t("lab.title")} intro={t("lab.intro")} back="/" backLabel={t("nav.home")} />
  <MenuList>
    <MenuRow title={t("lab.voz.title")} hint={t("lab.voz.hint")} href="/lab/voz" />
    <MenuRow title={t("lab.senas.title")} hint={t("lab.senas.hint")} href="/lab/senas" />
    <MenuRow title={t("lab.victorias")} hint={t("lab.victorias.hint")} href="/lab/victorias" />
  </MenuList>
</div>
