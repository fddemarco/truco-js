<script lang="ts">
  import { page } from "$app/state";
  import Lesson from "$lib/components/tutorial/Lesson.svelte";
  import { t } from "$lib/i18n.svelte";
  import { levelById } from "$lib/tutorial/levels";
  import { isLocked } from "$lib/tutorial/open";

  const level = $derived(levelById(page.params.level ?? ""));
</script>

{#if level && !isLocked(level.tier)}
  <!-- A new level starts from its first step. -->
  {#key level.id}<Lesson {level} />{/key}
{:else}
  <p class="card">
    {t(level ? "learn.seminar.locked" : "learn.notFound")}
    <a class="underline" href="/truco/learn">{t("learn.backToPath")}</a>
  </p>
{/if}
