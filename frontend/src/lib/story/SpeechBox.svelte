<script lang="ts">
  import { untrack } from "svelte";
  import { playFile } from "$lib/audio.svelte";
  import { avatarSrc, type Character } from "$lib/avatar/avatar";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import Marked from "./Marked.svelte";
  import { plain } from "./marks";

  // The story's dialog box, in the comics and at Rock's table: who speaks, and their line, letter
  // by letter with its blip. Whoever shows it decides what a tap does, and asks `finish` first.
  let {
    who,
    text: marked,
    pause = 0,
    whole = false,
    asks = false,
    voice,
  }: {
    /** Null for whoever tells the story. */
    who: Character | null;
    /** With its marks (`marks.ts`). */
    text: string;
    /** The milliseconds before the first letter. */
    pause?: number;
    /** All of it at once. */
    whole?: boolean;
    /** It waits for an answer: a tap doesn't go on. */
    asks?: boolean;
    /** A recording of the line: it is heard, not typed. */
    voice?: string;
  } = $props();

  const text = $derived(plain(marked));
  const LETTER_MS = 28;
  let written = $state(0);
  const writing = $derived(written < text.length);

  $effect(() => {
    const { length } = text;
    if (whole) {
      written = length;
      return;
    }
    written = 0;
    const pitch = who === "rock" ? 0.7 : who ? 1.5 : 1;
    let timer = setTimeout(
      write,
      untrack(() => pause),
    );
    function write() {
      if (written >= length) return; // a tap has written it all
      if (!written && voice) playFile(voice);
      written += 1;
      const letter = text[written - 1];
      if (!voice && written % 3 === 1 && letter !== " ") playFile("/audio/story/letter.ogg", pitch);
      if (written >= length) return;
      timer = setTimeout(write, /[.,:?!]/.test(letter) ? LETTER_MS * 6 : LETTER_MS);
    }
    return () => clearTimeout(timer);
  });

  /** Writes what is left of the line. False: there was nothing left. */
  export function finish(): boolean {
    if (!writing) return false;
    written = text.length;
    return true;
  }
</script>

<div class="box" class:silent={!text}>
  {#if who}
    <img class="face" src={avatarSrc(who)} alt="" draggable="false" />
    <span class="name">{CHARACTER_NAMES[who]}</span>
  {/if}
  <!-- All of it is there from the start, so that no word jumps to the next line. -->
  <p class="line" class:told={!who} aria-hidden="true">
    <Marked text={marked} {written} />
  </p>
  <p class="sr-only" aria-live="polite">{text}</p>
  {#if text && !writing && !asks}<span class="more" aria-hidden="true"></span>{/if}
</div>

<style>
  /* Its letters are large, its edge is double, and it is always as tall. */
  .box {
    position: relative;
    display: flex;
    min-height: 6.9rem;
    align-items: center;
    gap: 0.9rem;
    border: 3px solid #fff4e2;
    border-radius: 0.6rem;
    margin-top: 0.7rem;
    padding: 0.8rem 1.6rem 0.8rem 0.8rem;
    background: linear-gradient(#2b2f6b, #14163a);
    box-shadow:
      0 0 0 3px #14163a,
      0 0 0 5px #b98a3e,
      inset 0 0 0 2px #0b0c22;
    color: #fff;
  }
  .silent {
    visibility: hidden;
  }
  .face {
    width: 4.5rem;
    height: 4.5rem;
    flex: none;
    border: 2px solid #fff4e2;
    border-radius: 0.35rem;
    background: #6f86c9;
    object-fit: cover;
  }
  .name {
    position: absolute;
    top: -0.95rem;
    left: 0.9rem;
    border: 2px solid #fff4e2;
    border-radius: 0.35rem;
    padding: 0.05rem 0.7rem;
    background: #7a1f2b;
    font-weight: 800;
  }
  .line {
    flex: 1;
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.35;
    text-shadow: 1px 2px 0 #07081a;
  }
  .told {
    padding-left: 0.6rem;
    color: #ffe9b8;
  }
  .more {
    position: absolute;
    right: 0.8rem;
    bottom: 0.6rem;
    border: 0.45rem solid transparent;
    border-top-color: var(--color-amber-300);
    border-bottom: 0;
    animation: more 0.9s steps(2) infinite;
  }
  @keyframes more {
    to {
      translate: 0 0.35rem;
    }
  }
  @media (min-width: 800px), (max-height: 480px) {
    .box {
      min-height: 6.4rem;
    }
    .line {
      font-size: 1.35rem;
    }
  }
  /* A phone on its side has no room for all that. */
  @media (max-height: 480px) {
    .box {
      min-height: 4.4rem;
      padding-block: 0.4rem;
    }
    .face {
      width: 3.4rem;
      height: 3.4rem;
    }
    .line {
      font-size: 1.05rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .more {
      animation: none;
    }
  }
</style>
