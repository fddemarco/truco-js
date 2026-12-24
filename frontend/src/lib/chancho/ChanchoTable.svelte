<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import Hand from "$lib/components/Hand.svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { CHANCHO_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import RoundPanel from "./RoundPanel.svelte";
  import { cardText, eventText, numberName } from "./text";
  import { sameCard, suitOf, type Card, type ChanchoEvent, type ChanchoView } from "./types";

  // Chancho va's table, inside the table kit's shell: the other players across the top (their
  // letters, a ✓ once they chose their card, a hand once it is down), the felt in the middle,
  // this seat's four cards and the big hand button at the bottom. Tap a card to pass it (tap
  // another to change it, V4.3); the button, or the space bar, puts the hand down.
  let {
    view,
    events,
    busy,
    onPass,
    onChancho,
  }: {
    view: ChanchoView;
    /** The events of the move on screen (the beat), else none. */
    events: ChanchoEvent[];
    busy: boolean;
    onPass: (card: Card) => void;
    onChancho: () => void;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  const me = $derived(view.me ?? null);
  const n = $derived(view.seats.length);
  const others = $derived(
    me === null
      ? view.seats
      : Array.from({ length: n - 1 }, (_, i) => view.seats[(me + 1 + i) % n]),
  );
  const mine = $derived(me !== null ? view.seats[me] : null);
  const inRound = $derived(view.hand_number > 0 && !view.can_deal && !view.finished);
  const playing = $derived(inRound && mine !== null && !mine.out);
  const canPass = $derived(playing && view.passing && !busy);
  const canPlant = $derived(playing && !mine?.planted && !busy);
  const race = $derived(view.race ?? null);
  const showRound = $derived(
    !view.ended && !busy && (view.can_deal || view.finished) && !!view.last_round,
  );

  const hint = $derived(playing && !mine?.planted ? (view.hint ?? null) : null);
  const hintText = $derived(
    hint?.chancho
      ? t("chancho.hint.chancho")
      : hint?.card
        ? t("chancho.hint.pass", { card: cardText(hint.card) })
        : null,
  );
  const isHint = (c: Card) => !!hint?.card && sameCard(hint.card, c);
  const chosen = (c: Card) => !!view.my_choice && sameCard(view.my_choice, c);

  function pass(c: Card) {
    if (canPass && !chosen(c)) onPass(c);
  }

  function plant() {
    if (canPlant) onChancho();
  }

  function onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    if (e.code === "Space" || e.key === "Enter") {
      if (!canPlant) return;
      e.preventDefault();
      plant();
    } else if (/^[1-4]$/.test(e.key)) {
      const c = view.my_cards[Number(e.key) - 1];
      if (c) pass(c);
    }
  }

  const line = $derived.by(() => {
    const shown = events.length ? events : view.events.slice(-2);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? null;
  });

  const prompt = $derived.by(() => {
    if (!playing) return null;
    if (mine?.planted) return t("chancho.handDown");
    if (race) return t("chancho.followNow", { name: view.seats[race.first]?.name ?? "" });
    if (view.my_choice) return t("chancho.chosen", { card: cardText(view.my_choice) });
    return t("chancho.pickCard");
  });
</script>

<svelte:window onkeydown={onKey} />

<div
  class="table-panel fixed inset-0 z-30 flex flex-col gap-2 overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 select-none"
>
  <MascotFloor game="chancho" gameId={view.id} over={view.finished} />
  <!-- the letters: everyone's way to CHANCHO -->
  <header class="flex items-start gap-2 text-xs">
    <TableMenu home="/chancho" guide={CHANCHO_GUIDE} {rules} />
    <div
      class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5"
      data-testid="score"
    >
      {#each view.seats as s (s.seat)}
        <div
          class="rounded-full px-2.5 py-1 {s.seat === me
            ? 'bg-amber-400/25 ring-1 ring-amber-300/60'
            : 'bg-black/30'} {s.out ? 'opacity-50' : ''}"
        >
          <span class="font-semibold {s.out ? 'line-through' : ''}">{s.name}</span>
          <span
            class="ml-1 font-black tracking-widest"
            aria-label={t("chancho.letters", { n: s.letters })}
          >
            {#each view.word.split("") as letter, i (i)}<span
                class={i < s.letters ? "text-rose-300" : "text-amber-100/25"}>{letter}</span
              >{/each}
          </span>
        </div>
      {/each}
      <span class="text-amber-100/60">{t("chancho.roundNumber", { n: view.hand_number })}</span>
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- the other players -->
  <section class="flex justify-around gap-1">
    {#each others as s (s.seat)}
      <div
        class="relative flex min-w-0 flex-col items-center rounded-xl px-1 py-1 transition {s.planted
          ? 'bg-rose-400/20 ring-2 ring-rose-300'
          : ''} {s.out ? 'opacity-40 grayscale' : ''}"
        data-testid="seat-{s.seat}"
      >
        <div class="relative">
          <Avatar character={s.character} label={s.name} class="w-12 sm:w-16" />
          {#if view.dealer === s.seat}
            <span
              class="absolute -right-2 -bottom-1 rounded-full bg-amber-400 px-1.5 text-[0.6rem] font-bold text-amber-950"
              >{t("chancho.dealer")}</span
            >
          {/if}
          {#if s.planted}
            <span class="hand-down absolute -top-2 -left-2 text-2xl" data-testid="planted-{s.seat}"
              >✋</span
            >
          {/if}
        </div>
        <span class="max-w-24 truncate text-xs font-semibold">{s.name}</span>
        <div class="mt-0.5 flex h-8 items-center gap-1">
          {#if s.cards}
            <Hand cards={s.cards} width={14} label={s.name} />
          {/if}
          {#if view.passing && s.chose && !s.out}
            <span class="text-xs text-emerald-300" title={t("chancho.ready")}>✓</span>
          {/if}
        </div>
      </div>
    {/each}
  </section>

  <!-- the felt: the hands going down, or the numbers in play -->
  <section
    data-solid
    class="felt-inset relative flex min-h-0 flex-1 flex-col items-center justify-center gap-2 rounded-[2rem] p-3 {race
      ? 'race'
      : ''}"
  >
    {#if race}
      <p class="text-3xl font-black text-rose-200 sm:text-5xl" data-testid="race">¡Chancho!</p>
      <div class="flex flex-wrap justify-center gap-1 text-3xl">
        {#each view.seats.filter((s) => s.planted) as s (s.seat)}
          <span class="hand-down" title={s.name}>✋</span>
        {/each}
      </div>
    {:else}
      <p class="text-sm text-emerald-100/70">
        {t("chancho.numbers", { numbers: view.numbers.map(numberName).join(", ") })}
      </p>
    {/if}
  </section>

  <p class="min-h-6 text-center text-sm font-semibold" aria-live="polite">{line ?? ""}</p>

  {#if me !== null && mine}
    <section class="flex flex-col items-center gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {#if hintText}
        <p class="text-center text-xs font-semibold text-emerald-200" data-testid="hint">
          💡 {hintText}
        </p>
      {/if}
      <p class="min-h-5 text-center text-sm text-amber-100/80">{prompt ?? ""}</p>
      <div class="flex items-end justify-center gap-3">
        <div class="lively flex justify-center gap-2" data-testid="my-hand">
          {#each view.my_cards as c, i (`${c.number}-${c.suit}`)}
            <button
              type="button"
              class="relative rounded-lg transition {chosen(c)
                ? '-translate-y-4 ring-4 ring-amber-300'
                : canPass
                  ? 'hover:-translate-y-1'
                  : ''}"
              disabled={!canPass}
              aria-pressed={chosen(c)}
              aria-label="{cardText(c)} ({i + 1})"
              onclick={() => pass(c)}
            >
              <PlayingCard number={c.number} suit={suitOf(c)} class="w-16 sm:w-24" />
              {#if isHint(c)}
                <span class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-xs"
                  >💡</span
                >
              {/if}
              {#if chosen(c)}
                <span
                  class="absolute inset-x-0 -bottom-5 text-center text-[0.65rem] font-bold text-amber-200"
                  >{t("chancho.passing")}</span
                >
              {/if}
            </button>
          {/each}
        </div>
        <button
          type="button"
          class="chancho-button flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full text-3xl font-black shadow-xl transition sm:h-24 sm:w-24 {canPlant
            ? race
              ? 'bg-rose-500 text-white hover:bg-rose-400'
              : 'bg-amber-400 text-amber-950 hover:bg-amber-300'
            : 'bg-black/30 text-amber-100/40'} {hint?.chancho ? 'ring-4 ring-emerald-300' : ''}"
          disabled={!canPlant}
          onclick={plant}
          data-testid="chancho-button"
        >
          ✋
          <span class="text-[0.6rem] font-bold tracking-wide uppercase">¡Chancho!</span>
        </button>
      </div>
      <p class="hidden text-[0.65rem] text-amber-100/40 sm:block">{t("chancho.keys")}</p>
    </section>
  {/if}

  {#if showRound}
    <RoundPanel {view} />
  {/if}
</div>

<style>
  .hand-down {
    animation: slap 0.25s ease-out;
  }
  @keyframes slap {
    from {
      transform: translateY(-14px) scale(1.4);
      opacity: 0;
    }
    to {
      transform: none;
      opacity: 1;
    }
  }
  .race {
    box-shadow: inset 0 0 50px 8px rgb(251 113 133 / 0.45);
  }
  @media (prefers-reduced-motion: reduce) {
    .hand-down {
      animation: none;
    }
  }
</style>
