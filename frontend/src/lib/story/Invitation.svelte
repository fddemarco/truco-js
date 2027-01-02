<script lang="ts">
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import { goto } from "$app/navigation";
  import { scoreScene } from "$lib/audio.svelte";
  import { artUrl } from "$lib/art";
  import type { Character } from "$lib/avatar/avatar";
  import Icon from "$lib/components/Icon.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { warmLocalTable } from "$lib/local/localTable";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import { dealFriendly, practiceFor } from "./match";
  import ClassScene from "./ClassScene.svelte";
  import SkipButton from "./SkipButton.svelte";
  import SpeechBox from "./SpeechBox.svelte";
  import StoryMap from "./StoryMap.svelte";
  import { comicsOf, decline, startLeague, story, tierOf } from "./story.svelte";
  import { TIER_IDS } from "./tiers";

  // What joins the comic to the map: Rock invites the player to the first league. Whoever says yes
  // hears how it is played, over its map, and starts it. Whoever says no can play his other pupil
  // or have his class, and finds him asking again the next time.
  let { me }: { me: { name: string; character: Character } } = $props();

  const id = TIER_IDS[0];
  const tier = tierOf(id);
  const pupil = CHARACTER_NAMES[tier.rivals[0].character];

  // In a comic they have already met.
  const ASKS = [...(comicsOf(id).length ? [] : ["hello"]), "potential", "ask"];
  const SAID = {
    ask: ASKS,
    again: ["askAgain"],
    format: ["format.0", "format.1", "format.2", "format.3"],
  };
  let part = $state<keyof typeof SAID | "no">(story().declined ? "again" : "ask");
  let at = $state(0);

  const lines = $derived(part === "no" ? ["okay"] : SAID[part]);
  const text = $derived(
    t(`truco.story.invite.${lines[at]}` as MessageKey, {
      rivals: tier.rivals.length,
      name: pupil,
    }),
  );
  const last = $derived(at + 1 >= lines.length);
  /** Something to choose: only its buttons go on. */
  const choosing = $derived(last && part !== "format");

  let box = $state<ReturnType<typeof SpeechBox>>();
  const calm =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let score: ReturnType<typeof scoreScene> | null = null;
  const sound = () => score?.play("/audio/story/rock.ogg", null);
  onMount(() => {
    warmLocalTable("truco");
    score = scoreScene();
    sound();
    return () => score?.stop();
  });

  function say(what: typeof part) {
    part = what;
    at = 0;
  }
  function next() {
    sound();
    if (box?.finish() || choosing) return;
    if (last) startLeague(id);
    else at += 1;
  }
  /** To what there is to choose, or to the league. */
  function skip() {
    if (part === "format") startLeague(id);
    else at = lines.length - 1;
  }

  let studying = $state(false);
  let busy = $state(false);
  let error = $state<string | null>(null);
  async function friendly() {
    busy = true;
    error = null;
    const dealt = await dealFriendly(practiceFor(id));
    if ("error" in dealt) {
      error = dealt.error;
      busy = false;
    } else await goto(dealt.path);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions
  (the button does the same for a keyboard) -->
<dialog
  class="theme-table"
  aria-label={t("truco.story.invite.title")}
  data-testid="story-invitation"
  oncancel={(event) => {
    event.preventDefault();
    skip();
  }}
  onclick={next}
  onkeydown={(event) => {
    if (event.key === "ArrowRight") next();
  }}
  out:fade={{ duration: calm ? 0 : 450 }}
  {@attach (el) => el.showModal()}
>
  <div class="top">
    <!-- Only where a tap doesn't go on: there it is the way out. -->
    {#if choosing}
      <a class="quiet" href="/truco" onclick={(event) => event.stopPropagation()}
        >{t("truco.story.invite.leave")}</a
      >
    {/if}
    <button
      type="button"
      class="quiet ml-auto"
      aria-label={t("truco.comic.mute")}
      aria-pressed={profile.muted}
      onclick={(event) => {
        event.stopPropagation();
        updateProfile({ muted: !profile.muted });
      }}><Icon name={profile.muted ? "mute" : "sound"} class="h-5 w-5" /></button
    >
  </div>
  <div class="room">
    {#if part === "format"}
      <div class="map" inert in:fade={{ duration: calm ? 0 : 450 }}>
        <StoryMap {id} {me} waiting={false} />
      </div>
    {:else}
      <img src={artUrl("/comics/opening/alone.webp")} alt="" draggable="false" />
    {/if}
  </div>
  <div class="foot">
    {#key text}<SpeechBox bind:this={box} who="rock" {text} whole={calm} asks={choosing} />{/key}
    {#if error}<p class="font-semibold text-red-300" role="alert">{error}</p>{/if}
    {#if !choosing}
      <!-- svelte-ignore a11y_autofocus -->
      <button type="button" class="sr-only" autofocus
        >{t(last ? "truco.comic.end" : "truco.comic.next")}</button
      >
    {:else}
      <!-- Over the picture, as the options of a question: nothing changes its size when they come. -->
      <div class="buttons">
        {#if part === "no"}
          <button type="button" class="btn" disabled={busy} onclick={friendly}
            >{t("truco.story.invite.friendly", { name: pupil })}</button
          >
          <button
            type="button"
            class="btn"
            onclick={(event) => {
              event.stopPropagation();
              studying = true;
            }}>{t("truco.story.invite.classes")}</button
          >
          <button
            type="button"
            class="btn btn-primary"
            disabled={busy}
            onclick={(event) => {
              event.stopPropagation();
              say("format");
            }}>{t("truco.story.invite.changed")}</button
          >
        {:else}
          <button
            type="button"
            class="btn"
            onclick={(event) => {
              event.stopPropagation();
              decline();
              say("no");
            }}>{t("truco.story.invite.no")}</button
          >
          <button
            type="button"
            class="btn btn-primary"
            onclick={(event) => {
              event.stopPropagation();
              say("format");
            }}>{t("truco.story.invite.yes")}</button
          >
        {/if}
      </div>
    {/if}
  </div>
  <SkipButton onSkip={skip} away={choosing} />
</dialog>
{#if studying}<ClassScene {id} onDone={() => (studying = false)} />{/if}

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
    cursor: pointer;
    user-select: none;
  }
  .top {
    display: flex;
    flex: none;
    align-items: center;
    padding: 0.4rem 0.75rem;
  }
  .quiet {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    padding-inline: 0.75rem;
    color: #fff4e2;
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
  /* The map is square, over a line with a name. */
  .map {
    width: min(94cqw, 100cqh - 3rem);
  }
  .foot {
    position: relative;
    width: min(100%, 60rem);
    flex: none;
    align-self: center;
    padding: 0.4rem 0.75rem 0.9rem;
  }
  .buttons {
    position: absolute;
    right: 0.75rem;
    bottom: 100%;
    left: 0.75rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    margin-bottom: 0.9rem;
    gap: 0.6rem;
  }
  .buttons .btn {
    min-width: 9rem;
    min-height: 3rem;
    justify-content: center;
    font-size: 1.05rem;
  }
  @media (max-width: 639px) {
    .buttons .btn {
      flex: 1 1 40%;
    }
  }
</style>
