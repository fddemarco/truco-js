<script lang="ts">
  import LearnHeader from "$lib/learn/LearnHeader.svelte";
  import Cheatsheet from "$lib/components/tutorial/Cheatsheet.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<section class="mx-auto max-w-3xl space-y-5">
  <LearnHeader
    title={t("learn.cheats.title")}
    back="/truco/learn"
    backLabel={t("learn.backToPath")}
  />
  <div data-look="chalkboard" class="theme-table table-panel rounded-2xl p-4 sm:p-6">
    <Cheatsheet />
  </div>
</section>
