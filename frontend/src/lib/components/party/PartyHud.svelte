<script lang="ts">
  import type { GameAction, GameView } from "$lib/api/client";
  import { cardName, suitSrc, type Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { colourOf, modName, modText, powerOf } from "$lib/party/catalog";
  import { manosText, ownerText, statusLines, whyText } from "$lib/party/inPlay";
  import {
    cardKey,
    nextStep,
    parseCard,
    powersOf,
    type Choice,
    type Field,
  } from "$lib/party/powers";
  import Avatar from "../Avatar.svelte";
  import PlayingCard from "../PlayingCard.svelte";
  import CardSmoke from "./CardSmoke.svelte";
  import PartyMarker from "./PartyMarker.svelte";

  interface Props {
    view: GameView;
    busy: boolean;
    onAct: (a: GameAction) => void;
    nameOf: (seat: number | null | undefined) => string;
    /** The phone's table: a slimmer strip. */
    compact?: boolean;
  }

  let { view, busy, onAct, nameOf, compact = false }: Props = $props();

  const party = $derived(view.party!);
  const now = $derived(party.in_play);
  const myTeam = $derived(view.me !== null ? view.seats[view.me].team : null);
  const hiddenSlots = $derived(Math.max(0, party.slots - party.revealed.length));
  /** The ones already over: every one revealed but the one in play. */
  const past = $derived(now ? party.revealed.slice(0, -1) : party.revealed);
  const nextText = $derived.by(() => {
    if (party.next_at === null) return t("party.allRevealed");
    const total = view.score[0] + view.score[1];
    return total >= party.next_at && now
      ? t("party.nextWaits")
      : t("party.next", { n: party.next_at, now: total });
  });

  const reacting = $derived(party.reaction !== null && party.reaction.seat === view.me);
  const powers = $derived(busy || reacting ? new Map() : powersOf(view.actions));
  const reactionMoves = $derived(
    reacting ? view.actions.filter((a) => a.kind === "usar_poder") : [],
  );

  // The power in play, when this seat can use it now, and a challenge to a carta falsa.
  const usable = $derived(now !== null && powers.has(now.id));
  const lines = $derived(statusLines(view, nameOf, usable));
  const owner = $derived(ownerText(party, view.team_names));
  const ownDot = $derived(
    now?.team == null ? "bg-amber-300" : now.team ? "bg-rose-400" : "bg-indigo-400",
  );

  // Why it is in play and who drew it, behind the question mark. On a phone what it does hangs
  // from the strip too, with a tap on it.
  let whyOpen = $state(false);
  let detailsOpen = $state(false);
  const why = $derived(whyText(view));
  $effect(() => {
    // Another one came into play: close what was open about the last.
    void party.revealed.length;
    void (now === null);
    whyOpen = detailsOpen = false;
  });

  // The power being set up: its moves and what was picked so far.
  let picking = $state<{ power: string; chosen: Choice } | null>(null);
  const moves = $derived(picking ? (powers.get(picking.power) ?? []) : []);
  const pickStep = $derived(picking ? nextStep(moves, picking.chosen) : null);

  $effect(() => {
    // The power stopped being legal (the turn moved on): close the picker.
    if (picking && !moves.length) picking = null;
  });

  function start(power: string) {
    picking = { power, chosen: {} };
    advance();
  }

  function choose(field: Field, value: string | number) {
    if (!picking) return;
    picking = { ...picking, chosen: { ...picking.chosen, [field]: value } };
    advance();
  }

  function advance() {
    const s = picking ? nextStep(moves, picking.chosen) : null;
    if (s && "done" in s) {
      onAct(s.done);
      picking = null;
    }
  }

  const QUESTION: Record<Field, Parameters<typeof t>[0]> = {
    target: "party.choose.target",
    card: "party.choose.card",
    number: "party.choose.number",
    suit: "party.choose.suit",
  };

  // The reaction's answers: a card from the hand (Pase entre socios, Pasala) or yes / pass.
  const reactionCards = $derived(reactionMoves.filter((a) => a.card));
  const reactionButtons = $derived(reactionMoves.filter((a) => !a.card));
</script>

{#snippet ownerLine()}
  <span class="flex min-w-0 items-center gap-1.5" data-testid="party-owner">
    <span class="size-2 shrink-0 rounded-full {ownDot}"></span>
    <span class="min-w-0 truncate font-bold">{owner}</span>
    {#if !compact && now && now.team !== null && now.team === myTeam}
      <span class="shrink-0 text-amber-100/70">({t("party.yours")})</span>
    {/if}
  </span>
{/snippet}

<!-- how many manos it lasts, and how many are left -->
{#snippet manos()}
  {#if now}
    <span class="flex shrink-0 items-center gap-1.5" data-testid="party-manos">
      <span class="flex gap-0.5" aria-hidden="true">
        {#each Array(now.manos) as _, i (i)}
          <span class="pip {i < now.manos_left ? 'on' : ''}"></span>
        {/each}
      </span>
      <!-- on the phone's one line the dots say it: the words are in what hangs from it -->
      <span class={compact ? "sr-only" : "whitespace-nowrap text-amber-100/80"}
        >{manosText(party)}</span
      >
    </span>
  {/if}
{/snippet}

{#snippet whyButton()}
  <button
    type="button"
    class="why shrink-0 rounded-full border border-amber-200/50 font-bold text-amber-100/90 hover:bg-white/15 aria-expanded:bg-amber-200 aria-expanded:text-amber-950"
    aria-label={t("party.why")}
    aria-expanded={whyOpen}
    title={compact || whyOpen ? undefined : why}
    data-testid="party-why"
    onclick={() => {
      whyOpen = !whyOpen;
      detailsOpen = false;
    }}>?</button
  >
{/snippet}

{#snippet whyLine()}
  <p
    class="rounded-lg bg-black/35 px-2 py-1.5 text-xs text-amber-100/90"
    data-testid="party-why-text"
  >
    {why}
  </p>
{/snippet}

{#snippet status()}
  {#each lines as line (line.team)}
    <p class="flex items-start gap-1.5 text-xs text-amber-100/80" data-testid="party-status">
      {#if now?.team === null}
        <span
          class="mt-1 size-2 shrink-0 rounded-full {line.team ? 'bg-rose-400' : 'bg-indigo-400'}"
        ></span>
        <span>{view.team_names[line.team]}: {line.text}</span>
      {:else}
        <span>{line.text}</span>
      {/if}
    </p>
  {/each}
{/snippet}

{#snippet useButtons()}
  {#if now && usable}
    <button
      type="button"
      class="power rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-black text-amber-950 transition"
      style="--c: {colourOf(powerOf(now.id))}"
      aria-label="{t('party.use')}: {modName(now.id)}"
      data-testid="power-{now.id}"
      onclick={() => start(now.id)}>{t("party.use")}</button
    >
  {/if}
  {#if powers.has("desafiar")}
    <button
      type="button"
      class="power rounded-lg bg-rose-500 px-3 py-1.5 text-sm font-black text-white transition"
      style="--c: #f43f5e"
      title={modText("desafiar")}
      data-testid="power-desafiar"
      onclick={() => start("desafiar")}>{modName("desafiar")}</button
    >
  {/if}
{/snippet}

<!-- the deck: the ones already over, dim, then the slots still face down -->
{#snippet deck()}
  <div class="flex flex-wrap items-center gap-1" data-testid="party-deck">
    {#if past.length}
      <span class="mr-0.5 text-[calc(var(--u)*0.65)] text-amber-100/60">{t("party.past")}</span>
    {/if}
    {#each past as r, i (i)}
      <span title="{modName(r.id)}\n{modText(r.id)}" data-testid="party-past">
        <PartyMarker id={r.id} size={20} dim />
      </span>
    {/each}
    {#each Array(hiddenSlots) as _, i (i)}
      <PartyMarker id={null} size={18} dim />
    {/each}
  </div>
  <p class="text-[calc(var(--u)*0.7)] text-amber-100/70" data-testid="party-next">{nextText}</p>
{/snippet}

{#snippet shownCards()}
  <!-- what only this seat was shown (Espía), and the cards everyone sees (Boca arriba) -->
  {#if party.peeks.length || Object.keys(party.face_up).length}
    <div class="flex flex-wrap gap-2 text-[0.65rem] text-amber-100/70">
      {#each party.peeks as p, i (i)}
        <span class="flex flex-col items-center gap-0.5" title={t("party.seen")}>
          <CardSmoke effect="espia">
            <PlayingCard
              number={p.card.number}
              suit={p.card.suit as Suit}
              class={compact ? "w-6" : "w-8"}
            />
          </CardSmoke>
          {nameOf(p.seat)}
        </span>
      {/each}
      {#each Object.entries(party.face_up) as [seat, c] (seat)}
        <span class="flex flex-col items-center gap-0.5" title={t("party.faceUp")}>
          <CardSmoke effect="boca_arriba">
            <PlayingCard number={c.number} suit={c.suit as Suit} class={compact ? "w-6" : "w-8"} />
          </CardSmoke>
          {nameOf(Number(seat))}
        </span>
      {/each}
    </div>
  {/if}
{/snippet}

<div
  class="party pointer-events-auto relative flex flex-col text-amber-50 {compact
    ? 'w-full max-w-md gap-1 rounded-xl px-2 py-1'
    : 'roomy w-full gap-2 rounded-2xl p-2.5'} border border-amber-200/20 bg-[var(--panel-dark)]/80 shadow-xl backdrop-blur"
  data-testid="party-hud"
>
  {#if compact}
    <!-- one line that is always there: what is in play, whose it is and for how long -->
    <div class="flex min-h-9 items-center gap-2">
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-2 text-left"
        aria-expanded={detailsOpen}
        data-testid="party-details"
        onclick={() => {
          detailsOpen = !detailsOpen;
          whyOpen = false;
        }}
      >
        {#if now}
          <PartyMarker id={now.id} size={30} />
          <span class="flex min-w-0 flex-col leading-tight">
            <span class="truncate text-sm font-black" data-testid="party-now"
              >{modName(now.id)}</span
            >
            <span class="flex min-w-0 items-center gap-2 text-[0.7rem]">
              {@render ownerLine()}
              {@render manos()}
            </span>
          </span>
        {:else}
          <PartyMarker id={null} size={26} dim />
          <span class="flex min-w-0 flex-col leading-tight">
            <span class="text-xs font-bold">{t("party.none")}</span>
            <span class="truncate text-[0.7rem] text-amber-100/70">{nextText}</span>
          </span>
        {/if}
      </button>
      {#if now}{@render whyButton()}{/if}
      {@render useButtons()}
    </div>
    {#if detailsOpen || (whyOpen && now)}
      <div
        class="absolute inset-x-0 top-full z-40 mt-1 flex flex-col gap-1.5 rounded-xl border border-amber-200/25 bg-[var(--panel-dark)]/95 p-3 shadow-xl"
        data-testid="party-more"
      >
        {#if whyOpen}
          <p class="text-xs text-amber-100/90" data-testid="party-why-text">{why}</p>
        {:else}
          {#if now}
            <p class="text-sm">{modText(now.id)}</p>
            <p class="text-xs font-bold text-amber-200">{manosText(party)}</p>
            {@render status()}
          {/if}
          {@render deck()}
        {/if}
      </div>
    {/if}
  {:else}
    <span class="text-[calc(var(--u)*0.65)] font-black tracking-wider text-amber-200/80 uppercase"
      >{t("party.title")}</span
    >
    {#if now}
      <div class="flex items-start gap-2">
        <PartyMarker id={now.id} size={40} />
        <div class="flex min-w-0 flex-1 flex-col gap-0.5 text-xs">
          <span class="flex items-center justify-between gap-1.5">
            <span class="min-w-0 text-base leading-tight font-black" data-testid="party-now"
              >{modName(now.id)}</span
            >
            {@render whyButton()}
          </span>
          {@render ownerLine()}
          {@render manos()}
        </div>
      </div>
      {#if whyOpen}{@render whyLine()}{/if}
      <p class="text-xs leading-snug text-amber-50/95">{modText(now.id)}</p>
      {@render status()}
      {#if usable || powers.has("desafiar")}
        <div class="flex flex-wrap gap-2">{@render useButtons()}</div>
      {/if}
    {:else}
      <p class="text-sm font-bold text-amber-100/85">{t("party.none")}</p>
    {/if}
    {@render shownCards()}
    <div class="flex flex-col gap-1 border-t border-amber-200/15 pt-2">{@render deck()}</div>
  {/if}

  {#if compact}{@render shownCards()}{/if}

  {#if party.flor}
    <p class="text-xs font-bold text-emerald-200" data-testid="party-flor">
      {party.flor.mega
        ? t("party.megaFlor", { team: view.team_names[party.flor.team] })
        : t("party.flor", {
            team: view.team_names[party.flor.team],
            n: Math.max(...Object.values(party.flor.values)),
          })}
    </p>
  {/if}

  {#if party.reaction && !reacting}
    <p class="text-[0.7rem] text-amber-100/80 italic">
      {t("party.waiting", {
        name: nameOf(party.reaction.seat),
        power: modName(party.reaction.power),
      })}
    </p>
  {/if}
</div>

<!-- picking what a power needs: one question at a time -->
{#if picking && pickStep && "field" in pickStep}
  {@const colour = picking.power === "desafiar" ? "#f43f5e" : colourOf(powerOf(picking.power))}
  <div
    class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
    role="presentation"
    onclick={(e) => e.target === e.currentTarget && (picking = null)}
  >
    <div
      class="dialog w-full max-w-md rounded-2xl border-2 bg-[var(--panel-dark)]/95 p-4 text-amber-50 shadow-2xl"
      style="--c: {colour}; border-color: {colour}"
      role="dialog"
      aria-modal="true"
      aria-label={modName(picking.power)}
      data-testid="power-picker"
    >
      <div class="mb-3 flex items-center gap-3">
        <PartyMarker id={picking.power} size={44} />
        <div>
          <h2 class="font-black">{modName(picking.power)}</h2>
          <p class="text-xs text-amber-100/70">{modText(picking.power)}</p>
        </div>
      </div>
      <p class="mb-2 text-sm font-bold">{t(QUESTION[pickStep.field])}</p>
      <div class="flex flex-wrap justify-center gap-2">
        {#each pickStep.options as option (option)}
          {#if pickStep.field === "card"}
            {@const c = parseCard(String(option))}
            {@const held = view.my_cards.find((m) => cardKey(m) === option)}
            <button
              type="button"
              class="choice rounded-md"
              aria-label={cardName(c.number, c.suit as Suit)}
              onclick={() => choose("card", option)}
            >
              <CardSmoke effect={held?.effect}>
                <PlayingCard number={c.number} suit={c.suit as Suit} class="w-16" />
              </CardSmoke>
            </button>
          {:else if pickStep.field === "suit"}
            <button
              type="button"
              class="choice flex h-14 w-14 items-center justify-center rounded-xl bg-amber-50/90"
              aria-label={String(option)}
              onclick={() => choose("suit", option)}
            >
              <img src={suitSrc(option as Suit)} alt="" class="h-9 w-9" />
            </button>
          {:else if pickStep.field === "target"}
            <button
              type="button"
              class="choice flex items-center gap-2 rounded-xl bg-black/40 px-4 py-2 font-bold"
              onclick={() => choose("target", option)}
            >
              <!-- the face too: whoever plays a whole team has one name for all of it -->
              <Avatar character={view.seats[Number(option)].character} label="" class="w-8" />
              {nameOf(Number(option))}
            </button>
          {:else}
            <button
              type="button"
              class="choice h-11 w-11 rounded-xl bg-black/40 font-mono text-lg font-black"
              onclick={() => choose("number", option)}>{option}</button
            >
          {/if}
        {/each}
      </div>
      <div class="mt-4 text-right">
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-sm text-amber-100/80 hover:bg-white/10"
          onclick={() => (picking = null)}>{t("party.cancel")}</button
        >
      </div>
    </div>
  </div>
{/if}

<!-- a power waits for this seat's answer: shield up, take the ronda back, pick a card to pass -->
{#if reacting && party.reaction && !busy}
  {@const power = party.reaction.power}
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
    <div
      class="dialog w-full max-w-md rounded-2xl border-2 bg-[var(--panel-dark)]/95 p-4 text-amber-50 shadow-2xl"
      style="--c: {colourOf(powerOf(power))}; border-color: {colourOf(powerOf(power))}"
      role="dialog"
      aria-modal="true"
      aria-label={t("party.reaction")}
      data-testid="party-reaction"
    >
      <p class="text-[0.7rem] font-black tracking-wider text-amber-200/80 uppercase">
        {t("party.reaction")}
      </p>
      <div class="my-2 flex items-center gap-3">
        <PartyMarker id={power} size={44} />
        <div>
          <h2 class="font-black">{modName(power)}</h2>
          <p class="text-xs text-amber-100/70">{modText(power)}</p>
        </div>
      </div>
      {#if reactionCards.length}
        <div class="flex flex-wrap justify-center gap-2">
          {#each reactionCards as a (cardKey(a.card!))}
            {@const held = view.my_cards.find((m) => cardKey(m) === cardKey(a.card!))}
            <button
              type="button"
              class="choice rounded-md"
              aria-label={cardName(a.card!.number, a.card!.suit as Suit)}
              onclick={() => onAct(a)}
            >
              <CardSmoke effect={held?.effect}>
                <PlayingCard number={a.card!.number} suit={a.card!.suit as Suit} class="w-16" />
              </CardSmoke>
            </button>
          {/each}
        </div>
      {/if}
      <div class="mt-3 flex justify-end gap-2">
        {#each reactionButtons as a (a.power)}
          <button
            type="button"
            class="rounded-xl px-4 py-2 font-bold {a.power === 'pasar'
              ? 'bg-white/10 text-amber-100'
              : 'bg-amber-400 text-amber-950'}"
            onclick={() => onAct(a)}
            >{a.power === "pasar" ? t("party.pass") : modName(a.power ?? "")}</button
          >
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  .party {
    --u: 1rem;
  }
  /* On a computer it grows with the scoreboard over it (Scoreboard's .plaque says how). */
  .party.roomy {
    --u: var(--score-unit, 1rem);
    --spacing: calc(var(--u) * 0.25);
    --text-xs: calc(var(--u) * 0.75);
    --text-sm: calc(var(--u) * 0.875);
    --text-base: var(--u);
  }
  .pip {
    width: calc(var(--u) * 0.5);
    height: calc(var(--u) * 0.5);
    border-radius: 9999px;
    border: 1px solid color-mix(in srgb, var(--table-line) 60%, transparent);
  }
  .pip.on {
    background: #fcd34d;
  }
  .why {
    width: calc(var(--u) * 1.15);
    height: calc(var(--u) * 1.15);
    font-size: calc(var(--u) * 0.7);
    line-height: 1;
    position: relative;
  }
  /* A finger's target around the small icon. */
  .why::after {
    content: "";
    position: absolute;
    inset: -0.65rem;
  }
  .power {
    box-shadow: 0 0 10px 1px var(--c);
    animation: pulse 2.4s ease-in-out infinite;
  }
  .power:hover,
  .power:focus-visible {
    transform: translateY(-2px) scale(1.06);
  }
  .dialog {
    box-shadow:
      0 0 28px -4px var(--c),
      0 20px 40px rgba(0, 0, 0, 0.5);
  }
  .choice {
    transition: transform 0.12s ease-out;
  }
  .choice:hover,
  .choice:focus-visible {
    transform: translateY(-3px);
    box-shadow: 0 0 12px var(--c);
  }
  @keyframes pulse {
    50% {
      box-shadow: 0 0 16px 3px var(--c);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .power {
      animation: none;
    }
  }
</style>
