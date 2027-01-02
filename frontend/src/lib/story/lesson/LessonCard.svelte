<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { t } from "$lib/i18n.svelte";
  import { warmLocalTable } from "$lib/local/localTable";
  import RockSays from "../RockSays.svelte";
  import { story, taught } from "../story.svelte";
  import { dealLesson } from "./table";

  // The match against Rock, in the place of the league until it is played or skipped. It goes
  // on where it was left.
  let {
    now,
    onStuck,
  }: {
    /** Straight to the table: the comic has just got there. */
    now: boolean;
    /** The table couldn't be dealt, and this card has to be seen. */
    onStuck: () => void;
  } = $props();

  let busy = $state(false);
  let error = $state<string | null>(null);

  onMount(() => warmLocalTable("truco"));
  $effect(() => {
    // Only once: if the table can't be dealt, trying again is for the player to ask.
    if (now) untrack(() => void play());
  });

  async function play() {
    if (busy) return;
    busy = true;
    error = null;
    const dealt = await dealLesson();
    if ("error" in dealt) {
      error = dealt.error;
      busy = false;
      onStuck();
    } else await goto(dealt.path);
  }
</script>

<section
  class="space-y-4 rounded-2xl border border-amber-100/15 bg-black/25 p-4 text-center"
  aria-labelledby="story-lesson"
>
  <h2 id="story-lesson" class="text-xl font-black text-amber-200">
    {t("truco.lesson.title")}
  </h2>
  <div class="text-left"><RockSays text={t("truco.lesson.invite")} /></div>
  <div class="flex flex-wrap justify-center gap-3">
    <button type="button" class="btn btn-primary" disabled={busy} onclick={play}
      >{t(story().lesson ? "truco.story.resume" : "truco.comic.end")}</button
    >
    <button type="button" class="btn" disabled={busy} onclick={taught}
      >{t("truco.lesson.skip")}</button
    >
  </div>
  {#if error}<p class="font-semibold text-red-300" role="alert">{error}</p>{/if}
</section>
