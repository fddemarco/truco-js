<script lang="ts">
  import { onMount } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import { scoreScene } from "$lib/audio.svelte";
  import { MOBILE_QUERY, SIDEWAYS_QUERY } from "$lib/controls";
  import { t } from "$lib/i18n.svelte";
  import { off } from "$lib/view";
  import TalkBox from "../TalkBox.svelte";
  import type { Lesson } from "./lesson.svelte";

  // What is said at the table during the lesson, in the box of the comics, where the
  // player's cards stay in sight. While it is there a tap anywhere goes on, except from a question:
  // that takes one answer, right or wrong, and then says which it was and why.
  let { lesson, onSkip }: { lesson: Lesson; onSkip: () => void } = $props();

  const line = $derived(lesson.lines[0] ?? null);
  // A phone on its side is asked to turn: the table's own notice, with nothing over it.
  const phone = new MediaQuery(MOBILE_QUERY, false);
  const onItsSide = new MediaQuery(SIDEWAYS_QUERY, false);
  const sideways = $derived(phone.current && onItsSide.current);
  let go = $state<HTMLButtonElement>();
  $effect(() => {
    // Whoever plays with a keyboard goes on from the answer.
    if (lesson.picked !== null) go?.focus();
  });
  let box = $state<ReturnType<typeof TalkBox>>();
  const calm =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The partido's own music, the same as in the comic.
  let score: ReturnType<typeof scoreScene> | null = null;
  const sound = () => score?.play("/audio/story/partido.ogg", null);
  onMount(() => {
    score = scoreScene();
    sound();
    return () => score?.stop();
  });

  function next() {
    sound();
    if (!box?.finish()) lesson.next();
  }
</script>

{#if line && !sideways}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions
    (the button does the same for a keyboard) -->
  <div class="over theme-table" onclick={next} data-testid="roca-talk">
    <div class="talk">
      <TalkBox bind:this={box} talk={lesson} whole={calm} />
      <div class="buttons">
        <button
          type="button"
          class="skip"
          onclick={(event) => {
            event.stopPropagation();
            onSkip();
          }}>{t("truco.lesson.skip")}</button
        >
        <!-- svelte-ignore a11y_autofocus -->
        <button
          type="button"
          class="btn btn-primary go"
          bind:this={go}
          autofocus
          {...off(lesson.asking)}>{t("truco.comic.next")}</button
        >
      </div>
    </div>
  </div>
{/if}

<style>
  .over {
    position: fixed;
    z-index: 57;
    display: grid;
    inset: 0;
    padding: 0.75rem;
    cursor: pointer;
    place-items: center;
    user-select: none;
  }
  .talk {
    width: min(100%, 44rem);
    animation: come 0.2s ease-out;
  }
  .buttons {
    display: flex;
    justify-content: space-between;
    margin-top: 0.8rem;
  }
  .skip {
    min-height: 2.75rem;
    border-radius: 0.75rem;
    padding-inline: 0.9rem;
    background: rgb(13 10 10 / 0.7);
    color: #fff4e2;
    font-weight: 700;
  }
  .go {
    min-width: 9rem;
    min-height: 2.75rem;
    justify-content: center;
    font-size: 1.05rem;
  }
  /* Lower, over the player's side of the felt, so that Roca's cards are seen. */
  @media (min-width: 800px) and (min-height: 500px) {
    .over {
      padding-bottom: 24vh;
      place-items: end center;
    }
  }
  /* A very low window: over the score, beside the felt. */
  @media (orientation: landscape) and (max-height: 499px) {
    .over {
      place-items: center start;
    }
    .talk {
      width: 43vw;
    }
  }
  @keyframes come {
    from {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .talk {
      animation: none;
    }
  }
</style>
