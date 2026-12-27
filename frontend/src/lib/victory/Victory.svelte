<script lang="ts">
  import { untrack } from "svelte";
  import { effectsVolume, hushMusic } from "$lib/audio.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import { track } from "./rig";
  import { taken } from "./build";
  import { paint, shape, stage } from "./stage";
  import { BUILT, LINE, MS, poseOf, viewOf, type Scene, type Word } from "./types";

  // The winning screen of a fighting game: the MVP's avatar takes the whole window for a few
  // seconds, is put together part by part, takes a pose and says one of its words out loud: nothing is written.
  // A tap or a key skips it at any time. The scenes say what is seen (scenes/);
  // here are the clock, the cut in and out, and the sound.
  let {
    scene,
    word,
    onDone,
    at = null,
    framed = false,
  }: {
    scene: Scene;
    /** What it says: nothing, without one. */
    word?: Word;
    onDone: () => void;
    /** Only this second, still and silent: for the preview. */
    at?: number | null;
    /** In a box of its own instead of the whole window, with nothing to skip it: for /dev. */
    framed?: boolean;
  } = $props();

  let width = $state(innerWidth);
  let height = $state(innerHeight);
  let svg = $state<SVGSVGElement>();
  let clock = $state(0);
  const now = $derived(at ?? clock);
  let box = $state({ width: 0, height: 0 });
  const view = $derived(
    framed && box.width ? viewOf(box.width, box.height) : viewOf(width, height),
  );
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Without motion it is one picture.
  const shown = $derived(still && at === null ? BUILT : now);
  // A slanted edge that goes by uncovers the scene, and at the end it fades away.
  const cut = $derived.by(() => {
    const b = track(shown, [[0, 0], [0.25, 1]]) * 130; // prettier-ignore
    return `polygon(0% 0, ${b}% 0, ${b - 30}% 100%, 0% 100%)`;
  });
  const fade = $derived(track(shown, [[MS / 1000 - 0.45, 1], [MS / 1000, 0]])); // prettier-ignore

  const drawn = $derived(stage(scene.character));
  let ready = $state(false);

  $effect(() => {
    if (!svg || !ready) return;
    paint(svg, poseOf(scene, shown, view));
    shape(svg, scene.body, taken(shown));
  });

  // The clock starts when the drawings are here and the sound can play (or won't).
  $effect(() => {
    if (at !== null) return;
    let frame = 0;
    let over = false;
    // Its sounds, which are always the same, and the word that it says over them.
    const { sound, voice } = untrack(() => {
      const loud = effectsVolume();
      if (!loud || typeof Audio === "undefined") return { sound: null, voice: null };
      const of = (name: string) => Object.assign(new Audio(`/audio/victory/${name}.ogg`), { volume: loud, preload: "auto" });
      return { sound: of(scene.character), voice: word ? of(`${scene.character}-${word.id}`) : null };
    }); // prettier-ignore
    let said = false;
    let back = () => {};
    void drawn.then(async (art) => {
      if (over) return;
      if (!art) return onDone(); // no connection: straight to the results
      if (sound) {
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
        if (clock * 1000 >= MS) return onDone();
        if (!said && clock >= LINE) {
          said = true;
          void voice?.play().catch(() => {});
        }
        frame = requestAnimationFrame(step);
      };
      step();
    });
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      sound?.pause();
      voice?.pause();
      back();
    };
  });

  function fill(node: SVGSVGElement) {
    void drawn.then((art) => {
      if (!art) return;
      node.innerHTML = art;
      ready = true;
    });
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab") return;
    e.preventDefault();
    e.stopPropagation();
    onDone();
  }
</script>

<svelte:window
  bind:innerWidth={width}
  bind:innerHeight={height}
  onkeydowncapture={at === null && !framed ? onkeydown : undefined}
/>

<div
  class="victory"
  bind:clientWidth={box.width}
  bind:clientHeight={box.height}
  role="dialog"
  aria-modal="true"
  aria-label={t("victory.label")}
  data-testid="victory"
  data-scene={scene.character}
>
  <svg
    bind:this={svg}
    style:clip-path={cut}
    style:opacity={fade}
    use:fill
    viewBox="{-view.wide / 2} {view.top} {view.wide} {900 - view.top}"
    aria-hidden="true"
  ></svg>
  {#if at === null && !framed}
    <button type="button" class="skip" aria-label={t("victory.skip")} onclick={onDone}>
      <span><Icon name="next" /></span>
    </button>
  {/if}
</div>

<style>
  .victory {
    position: fixed;
    inset: 0;
    margin: 0; /* whatever spaces its neighbours */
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
    padding: 0.55rem;
    color: #fff;
  }
  .skip:focus-visible span {
    outline: 3px solid #fcd34d;
  }
</style>
