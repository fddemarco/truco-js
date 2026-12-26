<script lang="ts">
  import { untrack } from "svelte";
  import { cardSrc, type Suit } from "$lib/cards";
  import { effectsVolume, hushMusic } from "$lib/audio.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import { paint, stage } from "./stage";
  import { viewOf, type Scene } from "./scene";

  // The winning screen of a fighting game: the MVP's avatar takes the whole window for a few
  // seconds, with its own voice and sounds. A tap or a key skips it at any time. The scene says
  // where everything is at each instant (scenes/); here is only the clock, the words and the sound.
  let {
    scene,
    name,
    onDone,
    at = null,
  }: {
    scene: Scene;
    /** The player's name. */
    name: string;
    onDone: () => void;
    /** Only this second, still and silent: for the preview. */
    at?: number | null;
  } = $props();

  let width = $state(innerWidth);
  let height = $state(innerHeight);
  let svg = $state<SVGSVGElement>();
  let clock = $state(0);
  const now = $derived(at ?? clock);
  const view = $derived(viewOf(width, height));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Without motion it is one picture: the pose he holds as he says his line.
  const shown = $derived(still && at === null ? scene.gone - 0.12 : now);
  const middle = $derived(50 + (100 * scene.at(view)) / view.wide);

  const drawn = $derived(stage(scene.character, scene.id));
  let ready = $state(false);

  $effect(() => {
    if (!svg || !ready) return;
    paint(svg, scene.pose(shown, view));
  });

  // The clock starts when the drawings are here and the sound can play (or won't).
  $effect(() => {
    if (at !== null) return;
    let frame = 0;
    let over = false;
    const { loud, sound } = untrack(() => {
      const loud = effectsVolume();
      return { loud, sound: loud && typeof Audio !== "undefined" ? new Audio(`/audio/victory/${scene.id}.ogg`) : null };
    }); // prettier-ignore
    let back = () => {};
    void drawn.then(async (art) => {
      if (over) return;
      if (!art) return onDone(); // no connection: straight to the results
      if (sound) {
        sound.volume = loud;
        back = hushMusic();
        await Promise.race([
          sound.play().catch(() => {}),
          new Promise((go) => setTimeout(go, 800)),
        ]);
        if (over) return;
      }
      const start = performance.now();
      const step = () => {
        // The sound leads while it plays: they stay together however slow the drawing is.
        const played = sound && !sound.paused && sound.currentTime > 0 ? sound.currentTime : null;
        clock = Math.max(clock, played ?? (performance.now() - start) / 1000);
        if (clock * 1000 >= scene.ms) return onDone();
        frame = requestAnimationFrame(step);
      };
      step();
    });
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      sound?.pause();
      back();
    };
  });

  function fill(node: SVGSVGElement) {
    void drawn.then((art) => {
      if (!art) return;
      node.innerHTML = art;
      for (const card of node.querySelectorAll<SVGImageElement>("[data-card]")) {
        const [number, suit] = card.dataset.card!.split("-");
        card.setAttribute("href", cardSrc(Number(number), suit as Suit));
      }
      ready = true;
    });
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab") return;
    e.preventDefault();
    e.stopPropagation();
    onDone();
  }
  const words = $derived(shown >= scene.line && shown < scene.gone);
  const titled = $derived(shown >= scene.title && shown < scene.gone);
</script>

<svelte:window
  bind:innerWidth={width}
  bind:innerHeight={height}
  onkeydowncapture={at === null ? onkeydown : undefined}
/>

<div
  class="victory"
  class:tall={view.tall}
  class:still
  role="dialog"
  aria-modal="true"
  aria-label={t("victory.label", { name })}
  data-testid="victory"
  data-scene={scene.id}
  style="--middle: {middle}%"
>
  <svg
    bind:this={svg}
    use:fill
    viewBox="{-view.wide / 2} {view.top} {view.wide} {900 - view.top}"
    aria-hidden="true"
  ></svg>
  {#if titled}
    <div class="title">
      <p class="mvp" aria-hidden="true"><span data-text="MVP">MVP</span></p>
      <p class="name"><span>{name}</span></p>
    </div>
  {/if}
  {#if words}
    <blockquote>
      <p lang="es">{scene.says}</p>
      {#if i18n.locale !== "es"}<p class="translated">{scene.translated}</p>{/if}
    </blockquote>
  {/if}
  {#if at === null}
    <button type="button" class="skip" onclick={onDone}><span>{t("victory.skip")}</span></button>
  {/if}
</div>

<style>
  .victory {
    --ink: #14181a;
    --cream: #f3e4c6;
    --red: #e04a24;
    --unit: min(1vw, 1.7vh);
    position: fixed;
    inset: 0;
    z-index: 70;
    overflow: clip;
    user-select: none;
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  /* The name goes on the free side of a wide window, and over the avatar on a tall one. */
  .title {
    position: absolute;
    top: 17%;
    right: calc(100% - var(--middle) + 24 * var(--unit));
    left: 5%;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    pointer-events: none;
  }
  .mvp {
    rotate: -5deg;
    font-size: calc(17 * var(--unit));
    font-weight: 900;
    font-style: italic;
    line-height: 0.8;
    letter-spacing: -0.03em;
    animation: slam 0.34s cubic-bezier(0.5, 0, 0.7, 1) both;
  }
  /* Its red lands a little off its line, like the sun's. */
  .mvp span {
    position: relative;
    display: inline-block;
    padding-right: 0.08em;
    color: var(--cream);
    -webkit-text-stroke: 0.13em var(--ink);
    paint-order: stroke fill;
  }
  .mvp span::before {
    position: absolute;
    inset: 0;
    z-index: -1;
    translate: 0.05em 0.06em;
    color: var(--red);
    -webkit-text-stroke: 0.13em var(--red);
    content: attr(data-text);
  }
  .name {
    max-width: 100%;
    margin-top: calc(1.4 * var(--unit));
    padding: calc(0.5 * var(--unit)) calc(2.2 * var(--unit));
    border: calc(0.45 * var(--unit)) solid var(--ink);
    background: var(--red);
    color: var(--cream);
    rotate: -5deg;
    transform: skewX(-12deg);
    font-size: calc(3.6 * var(--unit));
    font-weight: 900;
    line-height: 1.15;
    animation: swipe 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.2) 0.16s both;
  }
  .name span {
    display: block;
    overflow: hidden;
    transform: skewX(12deg);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  blockquote {
    position: absolute;
    bottom: 7%;
    left: 5%;
    max-width: calc(var(--middle) - 5% - 25 * var(--unit));
    margin: 0;
    padding: calc(1.5 * var(--unit)) calc(2.4 * var(--unit));
    border: calc(0.45 * var(--unit)) solid var(--ink);
    border-radius: calc(1.2 * var(--unit));
    background: var(--cream);
    color: var(--ink);
    font-size: calc(3.1 * var(--unit));
    font-weight: 800;
    line-height: 1.2;
    text-wrap: balance;
    pointer-events: none;
    animation: pop 0.24s cubic-bezier(0.3, 1.5, 0.5, 1) both;
  }
  .translated {
    margin-top: 0.3em;
    font-size: 0.68em;
    font-weight: 600;
  }

  .tall {
    --unit: min(1.9vw, 1.1vh);
  }
  .tall .title {
    top: 9%;
    right: 4%;
    left: 4%;
    align-items: center;
  }
  .tall blockquote {
    right: 5%;
    bottom: 4%;
    max-width: none;
    text-align: center;
  }

  /* All of it is the button. */
  .skip {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    padding: 1rem;
    cursor: pointer;
  }
  .skip span {
    border-radius: 999px;
    background: rgb(0 0 0 / 0.55);
    padding: 0.35rem 0.9rem;
    color: #fff;
    font-size: 0.875rem;
    font-weight: 600;
  }
  .skip:focus-visible span {
    outline: 3px solid #fcd34d;
  }

  @keyframes slam {
    from {
      transform: scale(3) rotate(-10deg);
      opacity: 0;
    }
    60% {
      transform: scale(0.92) rotate(1deg);
      opacity: 1;
    }
  }
  @keyframes swipe {
    from {
      transform: translateX(-120%) skewX(-12deg);
      opacity: 0;
    }
  }
  @keyframes pop {
    from {
      transform: scale(0.7) translateY(20%);
      opacity: 0;
    }
  }
  .still :global(*) {
    animation: none !important;
  }
</style>
