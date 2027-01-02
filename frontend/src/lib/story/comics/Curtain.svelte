<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import { APP_NAME } from "$lib/app";
  import { playFile } from "$lib/audio.svelte";
  import MatchLettering from "$lib/hub/MatchLettering.svelte";
  import { t } from "$lib/i18n.svelte";
  import type { MessageKey } from "$lib/i18n.svelte";

  // The curtain of a chapter, over the whole comic. It waits closed with the title on it and opens
  // by itself, or at a tap; at the end it closes, the name of the app lights up match by match, and
  // the music ends on its two beats, the second with the last words. A tap there shows it all at
  // once, and the next one leaves. With reduced motion nothing moves and every step is a tap.
  let {
    chapter,
    last,
    closes,
    calm,
    onLift,
    onDone,
  }: {
    chapter: number;
    /** Whether the whole story ends here. */
    last: boolean;
    closes: boolean;
    calm: boolean;
    /** It starts to open: what is behind it begins. */
    onLift: () => void;
    onDone: () => void;
  } = $props();

  /** How long the title is read, and how long the curtain moves. */
  const TITLE_MS = 3800;
  const MOVE_MS = 2700;
  /** The ending's music starts when the piece before is fading, and its two beats come this much
   * after the curtain starts to close (`curtain` and `finale`, scripts/music/scores/story.ts). */
  const MUSIC_MS = 500;
  const CHAN_MS = [MUSIC_MS + 3000, MUSIC_MS + 3500];

  /** The cloth and its rings, which last what the curtain moves (tools/sounds/effects.py). */
  let hush = () => {};
  const rustle = (how: "opens" | "closes") => (hush = playFile(`/audio/story/curtain-${how}.ogg`));
  $effect(() => () => hush());

  let lifting = $state(false);
  let lit = $state(false);
  let ended = $state(false);

  $effect(() => {
    if (closes) {
      if (calm) {
        playFile(`/audio/story/${last ? "finale" : "curtain"}.ogg`);
        lit = ended = true;
        return;
      }
      rustle("closes");
      const timers = [
        setTimeout(() => playFile(`/audio/story/${last ? "finale" : "curtain"}.ogg`), MUSIC_MS),
        setTimeout(() => (lit = true), CHAN_MS[0]),
        setTimeout(() => (ended = true), CHAN_MS[1]),
      ];
      return () => timers.forEach(clearTimeout);
    }
    lit = true;
    if (calm) return;
    const timer = setTimeout(lift, TITLE_MS);
    return () => clearTimeout(timer);
  });

  let opening: ReturnType<typeof setTimeout> | undefined;
  $effect(() => () => clearTimeout(opening));
  function lift() {
    if (lifting) return;
    lifting = true;
    onLift();
    if (calm) onDone();
    else {
      rustle("opens");
      opening = setTimeout(onDone, MOVE_MS);
    }
  }

  /** What a tap anywhere does. */
  export function tap() {
    if (!closes) return lift();
    if (ended) return onDone();
    hush();
    lit = ended = true;
  }
</script>

<div class="curtain" class:closes class:lifting class:ended class:calm style:--move="{MOVE_MS}ms">
  <div class="panel left"></div>
  <div class="panel right"></div>
  <div class="valance"></div>
  <div class="glow"></div>
  <div class="sign">
    <div class="name"><MatchLettering text={APP_NAME} {lit} /></div>
    <div aria-live="polite">
      {#if !closes}
        <p class="number">{t("truco.comic.chapter", { n: chapter })}</p>
        <p class="title">{t(`truco.comic.chapter.${chapter}` as MessageKey)}</p>
      {:else if ended}
        <p class="title" class:big={last}>
          {last ? t("truco.comic.theEnd") : t("truco.comic.chapterEnd", { n: chapter })}
        </p>
      {/if}
    </div>
  </div>
  <!-- Its click is the dialog's, as any other tap. -->
  <!-- svelte-ignore a11y_autofocus -->
  <button type="button" class="sr-only" autofocus
    >{t(
      !closes || !ended ? "truco.comic.next" : last ? "truco.comic.toStory" : "truco.comic.end",
    )}</button
  >
  {#if ended || calm}<span class="more" aria-hidden="true"></span>{/if}
</div>

<style>
  .curtain {
    --fold: clamp(3.2rem, 8vw, 7rem);
    --drop: clamp(4.2rem, 15vh, 9rem);
    --swag: calc(100% / 5) 100%;
    position: absolute;
    z-index: 2;
    inset: 0;
    overflow: hidden;
  }
  @media (max-width: 600px) {
    .curtain {
      --swag: calc(100% / 3) 100%;
    }
  }
  /* Velvet: the folds, a slower light over them, and the floor's shade. Each half is a little
     wider than half, so that no light comes through the middle. */
  .panel {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 50.5%;
    background:
      linear-gradient(rgb(20 0 4 / 0.55), transparent 35%, transparent 70%, rgb(20 0 4 / 0.6)),
      repeating-linear-gradient(
        90deg,
        rgb(255 120 90 / 0) 0,
        rgb(255 120 90 / 0.12) calc(var(--fold) * 1.15),
        rgb(255 120 90 / 0) calc(var(--fold) * 2.3)
      ),
      repeating-linear-gradient(
        90deg,
        #3c0509 0,
        #7d0f17 calc(var(--fold) * 0.2),
        #b51d29 calc(var(--fold) * 0.38),
        #97141f calc(var(--fold) * 0.55),
        #5e0a11 calc(var(--fold) * 0.82),
        #3c0509 var(--fold)
      );
    animation: shut var(--move) cubic-bezier(0.3, 0.1, 0.25, 1) backwards;
  }
  .left {
    --away: -18%;
    left: 0;
    transform-origin: 0 0;
  }
  .right {
    --away: 18%;
    right: 0;
    transform-origin: 100% 0;
  }
  /* The gold fringe along the floor. */
  .panel::after {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 1.1rem;
    border-top: 3px solid #f3cd72;
    background: repeating-linear-gradient(90deg, #8a5a16 0 2px, #e2b24c 2px 5px, #b98228 5px 7px);
    content: "";
  }
  .valance {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: var(--drop);
    filter: drop-shadow(0 0.5rem 0.6rem rgb(0 0 0 / 0.55));
    animation: drop calc(var(--move) * 0.7) ease-out backwards;
  }
  .valance::before,
  .valance::after {
    position: absolute;
    inset: 0;
    mask: radial-gradient(ellipse 54% 100% at 50% 0, #000 99%, transparent) 0 0 / var(--swag);
    content: "";
  }
  .valance::before {
    background: repeating-linear-gradient(90deg, #8a5a16 0 2px, #e2b24c 2px 5px, #b98228 5px 7px);
  }
  .valance::after {
    bottom: 0.7rem;
    background:
      radial-gradient(ellipse 54% 100% at 50% 0, transparent 55%, rgb(30 0 5 / 0.55)) 0 0 /
        var(--swag),
      linear-gradient(#4a060c, #a51823);
  }
  .glow {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      ellipse 62% 48% at 50% 48%,
      rgb(255 196 110 / 0.34),
      rgb(20 0 4 / 0.1) 62%,
      rgb(20 0 4 / 0.5)
    );
  }
  .sign {
    position: absolute;
    inset: var(--drop) 0 4.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: clamp(0.75rem, 4vh, 2.5rem);
    padding-inline: 1rem;
    text-align: center;
  }
  .name {
    width: min(70vw, 34rem, 95vh);
  }
  /* It keeps its room, so that the name doesn't move when the words come. */
  .sign > :last-child {
    min-height: clamp(4.5rem, 20vh, 8rem);
  }
  .number {
    color: #ffd98a;
    font-size: clamp(1rem, 3.4vh, 1.5rem);
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .title {
    color: #fff0cf;
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: clamp(2.1rem, min(12vw, 10vh), 4.5rem);
    line-height: 1.1;
    text-shadow: 0 0.08em 0 #3c0509;
    text-wrap: balance;
  }
  .big {
    font-size: clamp(3.5rem, min(18vw, 18vh), 7.5rem);
  }
  /* It waits for a tap: the arrow of the dialog box. */
  .more {
    position: absolute;
    bottom: calc(2.2rem + env(safe-area-inset-bottom));
    left: 50%;
    border: 0.7rem solid transparent;
    border-top-color: var(--color-amber-300);
    border-bottom: 0;
    margin-left: -0.7rem;
    animation: more 0.9s steps(2) infinite;
  }

  /* At the end, what is on it comes once it is closed. */
  .closes .glow,
  .closes .name {
    animation: appear 0.7s ease-out calc(var(--move) + 0.1s) backwards;
  }
  .closes .title {
    animation: beat 0.45s cubic-bezier(0.2, 1.6, 0.4, 1);
  }
  .ended .panel,
  .ended .valance,
  .ended .glow,
  .ended .name {
    animation: none;
  }
  .curtain:not(.closes) :is(.panel, .valance) {
    animation: none;
  }
  .lifting .panel.panel {
    animation: shut var(--move) cubic-bezier(0.5, 0, 0.7, 0.4) reverse forwards;
  }
  .lifting .valance.valance {
    animation: drop calc(var(--move) * 0.6) ease-in calc(var(--move) * 0.4) reverse both;
  }
  .lifting :is(.sign, .glow, .more) {
    opacity: 0;
    transition: opacity 0.35s;
  }
  .calm.calm * {
    animation: none;
  }

  /* Bunched up at its side, it unfolds as it comes. */
  @keyframes shut {
    from {
      transform: translateX(var(--away)) scaleX(0.16);
    }
  }
  @keyframes more {
    to {
      translate: 0 0.35rem;
    }
  }
  @keyframes drop {
    from {
      transform: translateY(-115%);
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @keyframes beat {
    from {
      opacity: 0;
      scale: 1.35;
    }
  }
</style>
