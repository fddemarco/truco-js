<script lang="ts">
  import type { GameAction, GameView } from "$lib/api/client";
  import { cardName, suitSrc, type Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { colourOf, modName, modText, powerOf, scopeOf } from "$lib/party/catalog";
  import {
    cardKey,
    nextStep,
    parseCard,
    powersOf,
    type Choice,
    type Field,
  } from "$lib/party/powers";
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
  const myTeam = $derived(view.me !== null ? view.seats[view.me].team : null);
  const hiddenSlots = $derived(Math.max(0, party.slots - party.revealed.length));
  // Each hidden slot turns up at the next multiple of the step: show when.
  const step = $derived(party.next_at !== null ? party.next_at / (party.revealed.length + 1) : 0);

  const reacting = $derived(party.reaction !== null && party.reaction.seat === view.me);
  const powers = $derived(busy || reacting ? new Map() : powersOf(view.actions));
  const reactionMoves = $derived(
    reacting ? view.actions.filter((a) => a.kind === "usar_poder") : [],
  );

  const mine = $derived(myTeam !== null ? party.charges[myTeam] : []);
  const theirs = $derived(myTeam !== null ? party.charges[1 - myTeam] : []);
  const active = $derived([
    ...(party.stage ? [party.stage] : []),
    ...party.permanents,
    ...party.effects,
  ]);
  const falsas = $derived(party.falsas.reduce((a, b) => a + b, 0));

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

  function tip(id: string): string {
    const scope = id === "desafiar" ? "jugador" : scopeOf(id);
    return `${modName(id)} · ${t("party.power", { n: id === "desafiar" ? 3 : powerOf(id) })} · ${t(`party.scope.${scope}`)}\n${modText(id)}`;
  }

  // The reaction's answers: a card from the hand (Pase entre socios, Pasala) or yes / pass.
  const reactionCards = $derived(reactionMoves.filter((a) => a.card));
  const reactionButtons = $derived(reactionMoves.filter((a) => !a.card));
</script>

<div
  class="party pointer-events-auto flex {compact
    ? 'flex-row flex-wrap items-center gap-1.5 px-2 py-1'
    : 'w-full flex-col gap-2 p-2.5'} rounded-2xl border border-amber-200/20 bg-[var(--panel-dark,#1c1209)]/80 text-amber-50 shadow-xl backdrop-blur"
  data-testid="party-hud"
>
  {#if !compact}
    <div class="flex flex-wrap items-baseline justify-between gap-x-2 text-[0.65rem]">
      <span class="font-black tracking-wider whitespace-nowrap text-amber-200/80 uppercase"
        >{t("party.title")}</span
      >
      <span class="text-amber-100/60">
        {party.next_at !== null ? t("party.next", { n: party.next_at }) : t("party.allRevealed")}
      </span>
    </div>
  {/if}
  <!-- the deck, on a row of its own (five markers and the title don't fit in one): revealed
       markers, then the slots still face down -->
  <div class="flex flex-wrap items-center gap-1" aria-label={t("party.title")}>
    <!-- by position: two modifiers revealed by the same mano share `at` -->
    {#each party.revealed as r, i (i)}
      <span title={tip(r.id)} data-testid="party-revealed">
        <PartyMarker id={r.id} size={compact ? 22 : 26} />
      </span>
    {/each}
    {#each Array(hiddenSlots) as _, i (i)}
      <span
        title={party.next_at !== null
          ? t("party.hidden", { n: Math.round(party.next_at + step * i) })
          : undefined}
      >
        <PartyMarker id={null} size={compact ? 18 : 22} dim />
      </span>
    {/each}
  </div>

  <!-- what changes the table now: the stage, permanents, this mano's effects -->
  {#if active.length}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each active as m, i (i)}
        <span
          class="flex items-center gap-1 rounded-full bg-black/30 py-0.5 pr-2 pl-0.5 text-[0.7rem]"
          title={tip(m.id)}
          style="color: {colourOf(powerOf(m.id))}"
        >
          <PartyMarker id={m.id} size={20} />
          {#if !compact}<span class="font-semibold">{modName(m.id)}</span>{/if}
          {#if m.manos_left !== null}
            <!-- the phone's strip has room for the number alone, as at the other games' tables -->
            {@const left =
              m.manos_left <= 1 ? t("party.lastMano") : t("party.manosLeft", { n: m.manos_left })}
            {#if compact}
              <span class="font-bold text-amber-200 tabular-nums" aria-hidden="true"
                >{m.manos_left}</span
              >
              <span class="sr-only">{left}</span>
            {:else}
              <span class="text-amber-100/60">{left}</span>
            {/if}
          {/if}
        </span>
      {/each}
    </div>
  {/if}

  <!-- the team's powers: a marker each, lit when it can be used now -->
  {#if mine.length || powers.has("desafiar")}
    <div class="flex flex-wrap items-center gap-1.5" data-testid="party-charges">
      {#if !compact}<span class="w-full text-[0.65rem] text-amber-100/60">{t("party.charges")}</span
        >{/if}
      {#each mine as id, i (i)}
        {@const usable = powers.has(id)}
        <button
          type="button"
          class="power rounded-full transition {usable ? 'usable' : ''}"
          style="--c: {colourOf(powerOf(id))}"
          disabled={!usable}
          title={tip(id)}
          aria-label="{t('party.use')}: {modName(id)}"
          data-testid="power-{id}"
          onclick={() => start(id)}
        >
          <PartyMarker {id} size={compact ? 28 : 34} dim={!usable} />
        </button>
      {/each}
      {#if powers.has("desafiar")}
        <button
          type="button"
          class="power usable flex items-center gap-1 rounded-full bg-rose-500/20 py-0.5 pr-2 pl-0.5 text-xs font-bold text-rose-200"
          style="--c: #f43f5e"
          title={tip("desafiar")}
          data-testid="power-desafiar"
          onclick={() => start("desafiar")}
        >
          <PartyMarker id="desafiar" size={compact ? 24 : 28} />
          {modName("desafiar")}
        </button>
      {/if}
    </div>
  {/if}

  {#if theirs.length && !compact}
    <div class="flex flex-wrap items-center gap-1">
      <span class="w-full text-[0.65rem] text-amber-100/60">{t("party.rivalCharges")}</span>
      {#each theirs as id, i (i)}
        <span title={tip(id)}><PartyMarker {id} size={20} /></span>
      {/each}
    </div>
  {/if}

  {#if falsas}
    <p
      class="flex items-center gap-1 text-[0.7rem] text-amber-100/80"
      title={t("party.falsas", { n: falsas })}
      data-testid="party-falsas"
    >
      <PartyMarker id="carta_falsa" size={18} />
      {compact ? `×${falsas}` : t("party.falsas", { n: falsas })}
    </p>
  {/if}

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
      class="dialog w-full max-w-md rounded-2xl border-2 bg-[var(--panel-dark,#1c1209)]/95 p-4 text-amber-50 shadow-2xl"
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
              class="choice rounded-xl bg-black/40 px-4 py-2 font-bold"
              onclick={() => choose("target", option)}>{nameOf(Number(option))}</button
            >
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
      class="dialog w-full max-w-md rounded-2xl border-2 bg-[var(--panel-dark,#1c1209)]/95 p-4 text-amber-50 shadow-2xl"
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
  .power.usable {
    box-shadow: 0 0 10px 1px var(--c);
    animation: pulse 2.4s ease-in-out infinite;
  }
  .power.usable:hover,
  .power.usable:focus-visible {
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
    .power.usable {
      animation: none;
    }
  }
</style>
