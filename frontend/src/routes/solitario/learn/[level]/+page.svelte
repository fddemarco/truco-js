<script lang="ts">
  import { page } from "$app/state";
  import { t } from "$lib/i18n.svelte";
  import { LessonSession } from "$lib/solitario/lesson.svelte";
  import { lessonOf, SOLITARIO_LESSONS } from "$lib/solitario/lessons";
  import SolitarioTable from "$lib/solitario/SolitarioTable.svelte";

  const lesson = $derived(lessonOf(page.params.level ?? ""));
  let again = $state(0); // one more each time the lesson is started over
</script>

{#if lesson}
  {#key `${lesson.id} ${again}`}
    <SolitarioTable game={new LessonSession(lesson)} onReplay={() => again++} />
  {/key}
{:else}
  <p class="card">
    {t("learn.notFound")}
    <a class="underline" href="{SOLITARIO_LESSONS.base}/learn">{t("learn.backToPath")}</a>
  </p>
{/if}
