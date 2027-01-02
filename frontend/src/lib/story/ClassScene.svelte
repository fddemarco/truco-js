<script lang="ts">
  import { onMount } from "svelte";
  import { artUrl } from "$lib/art";
  import { scoreScene } from "$lib/audio.svelte";
  import { t } from "$lib/i18n.svelte";
  import { off } from "$lib/view";
  import { classOf } from "./classes";
  import { Talk } from "./talk.svelte";
  import TalkBox from "./TalkBox.svelte";
  import type { TierId } from "./tiers";

  // One of Rock's classes out of the comics: again, from a league's page, or before a league that
  // has no comic. It is told over a picture, like them.
  let { id, onDone }: { id: TierId; onDone: () => void } = $props();

  const PICTURES: Record<TierId, string> = {
    neighborhood: "opening/again",
    provincial: "road/suitcase",
    national: "country/map",
    world: "world/pretend",
  };
  // svelte-ignore state_referenced_locally
  const talk = new Talk(classOf(id));
  const calm =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let box = $state<ReturnType<typeof TalkBox>>();
  let go = $state<HTMLButtonElement>();
  $effect(() => {
    if (talk.picked !== null) go?.focus();
  });

  let score: ReturnType<typeof scoreScene> | null = null;
  const sound = () => score?.play("/audio/story/rock.ogg", null);
  onMount(() => {
    score = scoreScene();
    sound();
    return () => score?.stop();
  });

  function next() {
    sound();
    if (box?.finish() || talk.asking) return;
    if (talk.lines.length > 1) talk.next();
    else onDone();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions
  (the button does the same for a keyboard) -->
<dialog
  class="theme-table"
  aria-label={t(`truco.class.${id}`)}
  data-testid="class-scene"
  oncancel={(event) => {
    event.preventDefault();
    onDone();
  }}
  onclick={(event) => {
    // It can be inside another scene, which has taps of its own.
    event.stopPropagation();
    next();
  }}
  {@attach (el) => el.showModal()}
>
  <div class="top">
    <h2>{t(`truco.class.${id}`)}</h2>
    <button
      type="button"
      class="quiet"
      onclick={(event) => {
        event.stopPropagation();
        onDone();
      }}>{t("truco.comic.skip")}</button
    >
  </div>
  <div class="room">
    <img src={artUrl(`/comics/${PICTURES[id]}.webp`)} alt="" draggable="false" />
  </div>
  <div class="foot">
    <TalkBox bind:this={box} {talk} whole={calm} above />
    <!-- svelte-ignore a11y_autofocus -->
    <button type="button" class="btn btn-primary" bind:this={go} autofocus {...off(talk.asking)}
      >{t(talk.lines.length > 1 ? "truco.comic.next" : "truco.class.end")}</button
    >
  </div>
</dialog>

<style>
  dialog {
    display: flex;
    width: 100vw;
    max-width: none;
    height: 100dvh;
    max-height: none;
    flex-direction: column;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
    background: #0d0a0a;
    color: #fff4e2;
    user-select: none;
  }
  .top {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    padding: 0.4rem 0.75rem;
  }
  h2 {
    font-weight: 800;
  }
  .quiet {
    min-height: 2.75rem;
    padding-inline: 0.75rem;
    font-weight: 700;
  }
  .room {
    display: grid;
    min-height: 0;
    flex: 1;
    overflow: hidden;
    place-items: center;
    container-type: size;
  }
  .room img {
    width: min(100cqw, 179.17cqh);
    height: min(100cqh, max(55.81cqw, min(100cqh, 90.9cqw)));
    object-fit: cover;
  }
  .foot {
    display: grid;
    width: min(100%, 60rem);
    flex: none;
    align-self: center;
    gap: 0.75rem;
    padding: 0.4rem 0.75rem 0.75rem;
  }
  .foot .btn {
    min-width: 9rem;
    min-height: 3rem;
    justify-content: center;
    justify-self: end;
    font-size: 1.05rem;
  }
</style>
