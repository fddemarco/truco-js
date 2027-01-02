<script lang="ts">
  import { page } from "$app/state";
  import { t } from "$lib/i18n.svelte";
  import { LessonSession } from "$lib/solitaire/lesson.svelte";
  import { lessonOf, SOLITAIRE_LESSONS } from "$lib/solitaire/lessons";
  import SolitaireTable from "$lib/solitaire/SolitaireTable.svelte";

  const lesson = $derived(lessonOf(page.params.level ?? ""));
  let again = $state(0); // one more each time the lesson is started over
</script>

{#if lesson}
  {#key `${lesson.id} ${again}`}
    <SolitaireTable game={new LessonSession(lesson)} onReplay={() => again++} />
  {/key}
{:else}
  <p class="card">
    {t("learn.notFound")}
    <a class="underline" href="{SOLITAIRE_LESSONS.base}/learn">{t("learn.backToPath")}</a>
  </p>
{/if}
