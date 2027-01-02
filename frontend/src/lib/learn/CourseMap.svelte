<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { LearnPath as Path } from "./course";
  import LearnHeader from "./LearnHeader.svelte";
  import LearnPath from "./LearnPath.svelte";
  import { progressOf, resetProgress, stars } from "./progress.svelte";

  // A game's course as a path. Its levels have no card of their own, so they show their number.
  let { course }: { course: Path } = $props();

  const mine = $derived(progressOf(course.game));
  const levels = $derived(
    course.levels.map((level) => ({
      id: level.id,
      title: level.title[i18n.locale],
      summary: level.summary[i18n.locale],
      stars: mine[level.id] && stars(mine[level.id]),
    })),
  );
</script>

<section class="mx-auto max-w-3xl space-y-4">
  <LearnHeader title={t("learn.title")} back={course.base} backLabel={nameOfGame(course.game)} />
  <p class="text-slate-700">{course.intro[i18n.locale]}</p>
  <LearnPath
    groups={[{ id: course.game, levels }]}
    base="{course.base}/learn"
    onreset={() => resetProgress(course.game)}
  />
</section>
