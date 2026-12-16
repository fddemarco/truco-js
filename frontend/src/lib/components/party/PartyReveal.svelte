<script lang="ts">
  import type { GameView } from "$lib/api/client";
  import { t } from "$lib/i18n.svelte";
  import { colourOf, modName, modText, powerOf, scopeOf } from "$lib/party/catalog";
  import PartyMarker from "./PartyMarker.svelte";

  let { view }: { view: GameView } = $props();

  // A modifier turned up: show it big over the table for a moment. Only reveals that happen
  // while this table is open (a reload doesn't replay the old ones). One mano can reveal two
  // (its points crossed two marks): they are shown one after the other.
  let seen = -1;
  type Shown = { id: string; team: number | null; key: number };
  let queue: Shown[] = [];
  let shown = $state<Shown | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function next() {
    clearTimeout(timer);
    shown = queue.shift() ?? null;
    if (shown) timer = setTimeout(next, 4200);
  }

  $effect(() => {
    const events = view.events;
    if (seen < 0) {
      seen = events.length;
      return;
    }
    for (let i = seen; i < events.length; i++) {
      const e = events[i];
      if (e.kind === "modificador" && e.power)
        queue.push({ id: e.power, team: e.team ?? null, key: i });
    }
    seen = events.length;
    if (!shown && queue.length) next();
  });
</script>

{#if shown}
  {#key shown.key}
    <button
      type="button"
      class="reveal fixed inset-x-0 top-[22%] z-[55] mx-auto flex w-fit max-w-sm flex-col items-center gap-2 rounded-3xl border-2 bg-[#1c1209]/90 px-6 py-5 text-center text-amber-50 backdrop-blur"
      style="--c: {colourOf(powerOf(shown.id))}; border-color: {colourOf(powerOf(shown.id))}"
      data-testid="party-reveal"
      onclick={next}
    >
      <PartyMarker id={shown.id} size={84} />
      <span class="text-[0.7rem] font-black tracking-widest text-amber-200/80 uppercase"
        >{t("party.title")} · {t(`party.scope.${scopeOf(shown.id)}`)}</span
      >
      <span class="text-2xl font-black">{modName(shown.id)}</span>
      {#if shown.team !== null}
        <span class="text-sm font-bold" style="color: var(--c)">{view.team_names[shown.team]}</span>
      {/if}
      <span class="text-sm text-amber-100/80">{modText(shown.id)}</span>
    </button>
  {/key}
{/if}

<style>
  .reveal {
    box-shadow:
      0 0 40px -2px var(--c),
      0 20px 50px rgba(0, 0, 0, 0.55);
    animation: flip 0.7s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
  }
  @keyframes flip {
    from {
      opacity: 0;
      transform: perspective(600px) rotateY(90deg) scale(0.8);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .reveal {
      animation: none;
    }
  }
</style>
