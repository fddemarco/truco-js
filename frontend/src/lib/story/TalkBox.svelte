<script lang="ts">
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import ResultMarker from "$lib/components/tutorial/ResultMarker.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { cards } from "$lib/tutorial/truco";
  import Marked from "./Marked.svelte";
  import { plain } from "./marks";
  import SpeechBox from "./SpeechBox.svelte";
  import type { Talk } from "./talk.svelte";

  // A `Talk` in the dialog box, with the options of its questions: at Rock's table, in the comics
  // and in his classes. Whoever shows it has the button that goes on.
  let {
    talk,
    whole = false,
    above = false,
  }: {
    talk: Talk;
    /** Every line at once, and not letter by letter. */
    whole?: boolean;
    /** The options go over what is above the box, which keeps its size. */
    above?: boolean;
  } = $props();

  const line = $derived(talk.lines[0] ?? null);
  const quiz = $derived(line?.quiz ?? null);
  const options = $derived(
    !quiz
      ? []
      : typeof quiz.options === "number"
        ? Array.from({ length: quiz.options }, () => null)
        : quiz.options.map(cards),
  );
  const text = $derived.by(() => {
    if (!line) return "";
    if (!quiz || talk.picked === null) return t(line.key);
    const verdict = talk.picked === quiz.right ? "right" : "wrong";
    return `${t(`truco.lesson.${verdict}`)} ${t(`${line.key}.why` as MessageKey)}`;
  });
  let box = $state<ReturnType<typeof SpeechBox>>();
  /** Writes what is left of the line. False: there was nothing left. */
  export const finish = (): boolean => box?.finish() ?? false;
</script>

<div class="talkbox">
  {#key text}
    <SpeechBox bind:this={box} who={line?.who ?? null} {text} {whole} asks={talk.asking} />
  {/key}
  {#if quiz}
    <div class="options" class:above role="group" aria-label={plain(t(line!.key))}>
      {#each options as hand, n (n)}
        {@const shown =
          talk.picked === null
            ? null
            : n === quiz.right
              ? "right"
              : n === talk.picked
                ? "wrong"
                : "other"}
        <button
          type="button"
          class="option {shown ?? ''}"
          class:hand
          disabled={shown !== null}
          onclick={(event) => {
            event.stopPropagation();
            talk.pick(n);
          }}
        >
          {#if hand}
            {#each hand as { number, suit } (`${number}${suit}`)}
              <PlayingCard {number} {suit} class="w-[clamp(2.6rem,12vw,4rem)]" />
            {/each}
          {:else}<span><Marked text={t(`${line!.key}.${n}` as MessageKey)} /></span>{/if}
          {#if shown === "right" || shown === "wrong"}
            <span class="mark"
              ><ResultMarker
                result={shown === "right" ? "win" : "lose"}
                label={t(shown === "right" ? "learn.correct" : "learn.wrong")}
                class="h-6 w-6"
              /></span
            >
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .talkbox {
    position: relative;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem;
    margin-top: 0.9rem;
  }
  .option {
    position: relative;
    display: flex;
    min-height: 3rem;
    flex: 1 1 8rem;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    border: 3px solid #fff4e2;
    border-radius: 0.6rem;
    padding: 0.5rem 0.9rem;
    background: #2b2f6b;
    color: #fff;
    font-size: 1.05rem;
    font-weight: 700;
  }
  .option.hand {
    flex: 0 1 auto;
    padding: 0.4rem;
  }
  .option:hover:enabled {
    border-color: var(--color-amber-300);
  }
  .option.right {
    border-color: #38bdf8;
  }
  .option.wrong {
    border-color: #f87171;
  }
  .option.other,
  .option.wrong {
    background: #1b1d40;
  }
  .option.other {
    color: rgb(255 255 255 / 0.6);
  }
  .mark {
    position: absolute;
    top: -0.7rem;
    right: -0.5rem;
    display: flex;
  }
  .options.above {
    position: absolute;
    right: 0;
    bottom: 100%;
    left: 0;
    margin-bottom: 0.9rem;
  }
</style>
