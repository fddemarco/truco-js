<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { levelOf, type Course } from "./course";
  import LessonPlayer from "./LessonPlayer.svelte";

  // A level by its id, or a way back to the course when there is none.
  let { course, id }: { course: Course; id: string } = $props();

  const level = $derived(levelOf(course, id));
</script>

{#if level}
  <!-- A new level starts from its first step. -->
  {#key level.id}<LessonPlayer {course} {level} />{/key}
{:else}
  <p class="card">
    {t("learn.notFound")}
    <a class="underline" href="{course.base}/learn">{t("learn.backToPath")}</a>
  </p>
{/if}
