<script lang="ts">
  import PageHeader from "$lib/components/PageHeader.svelte";
  import Cheatsheet from "$lib/components/tutorial/Cheatsheet.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<section class="mx-auto max-w-3xl space-y-5">
  <PageHeader
    title={t("learn.cheats.title")}
    intro={t("learn.cheats.intro")}
    back="/truco/learn"
    backLabel={t("learn.backToPath")}
  />
  <div class="theme-table table-panel rounded-2xl p-4 sm:p-6"><Cheatsheet /></div>
</section>
