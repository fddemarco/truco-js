<script lang="ts">
  import type { GameView } from "$lib/api/client";
  import { avatarSrc, characterFor } from "$lib/avatar/avatar";
  import { cardBack } from "$lib/cardBack";
  import { cardName, suitSrc, tantoCards, type Suit } from "$lib/cards";
  import { isMessageKey, t } from "$lib/i18n.svelte";
  import { newGame, tableExit } from "$lib/table/exit";
  import { off } from "$lib/view";
  import Gained from "$lib/achievements/Gained.svelte";
  import Icon from "./Icon.svelte";
  import PlayerSummary from "./PlayerSummary.svelte";
  import StatTile from "./StatTile.svelte";

  interface Props {
    view: GameView;
    /** The viewer's team; null for a spectator, who gets no win or loss. */
    myTeam: number | null;
    nameOf: (seat: number) => string;
  }

  let { view, myTeam, nameOf }: Props = $props();
  const exit = tableExit();

  const winner = $derived(view.result?.winner ?? null);
  const outcome = $derived(
    myTeam === null || winner === null ? "neutral" : winner === myTeam ? "win" : "lose",
  );
  const title = $derived(
    outcome === "win"
      ? t("end.win")
      : outcome === "lose"
        ? t("end.lose")
        : winner !== null
          ? t("end.winner", { team: view.team_names[winner] })
          : t("game.noWinner"),
  );

  // The fun facts as medallions: a short title, who, and the number or the cards. The full
  // sentence is a tooltip. Unknown keys (a newer server) are left out.
  const facts = $derived(
    view.stats.flatMap((f) => {
      const key = `stat.${f.key}`;
      const title = `statTitle.${f.key}`;
      if (!isMessageKey(key) || !isMessageKey(title)) return [];
      const seat = f.seat ?? null;
      return [
        {
          key: f.key,
          title: t(title),
          seat,
          // the best hand is its cards; its strength is a number nobody at the table knows
          value: f.key === "strongest_hand" ? null : f.value,
          cards: f.key === "best_tanto" ? tantoCards(f.cards) : f.cards,
          text: t(key, {
            name: seat !== null ? nameOf(seat) : "",
            value: f.value ?? "",
            mano: f.mano ?? "",
            cards: f.cards.map((c) => cardName(c.number, c.suit as Suit)).join(", "),
          }),
        },
      ];
    }),
  );
  const manos = $derived(facts.find((f) => f.key === "manos") ?? null);
  const awards = $derived(facts.filter((f) => f.key !== "manos" && f.seat !== null));

  function panel(id: Tab) {
    // With no players' tabs (no summaries), the general one is just the panel's content.
    if (!players.length) return {};
    return {
      role: "tabpanel",
      id: `end-panel-${id}`,
      "aria-labelledby": `end-tab-${id}`,
      ...off(tab !== id),
    } as const;
  }

  function character(seat: number) {
    return view.seats?.[seat]?.character ?? characterFor(seat);
  }

  // The tabs: the whole table's summary, then one per player, the same for everyone: the viewer
  // first, then the rest of their team, then the rivals (a spectator reads team 0 first).
  const first = $derived(view.me ?? 0);
  const players = $derived([...view.player_stats].sort((a, b) => place(a.seat) - place(b.seat)));
  const tabs = $derived<Tab[]>(["general", ...players.map((p) => p.seat)]);
  const average = $derived(
    Math.round((players.reduce((sum, p) => sum + p.strength, 0) / players.length) * 10) / 10,
  );
  type Tab = "general" | number;
  let tab = $state<Tab>("general");
  let tabList = $state<HTMLElement>();

  // The tabs are a carousel: three in sight, and the open one in the middle when it can be. The
  // general one and a 1 v 1's two players fit, so they have no arrows and nothing to scroll.
  const IN_SIGHT = 3;
  const carousel = $derived(tabs.length > IN_SIGHT);
  // On its own, so a new view with the same tabs doesn't pull back a strip that was swiped.
  const open = $derived(tabs.indexOf(tab));

  // scrollLeft, not scrollIntoView, which would scroll the table behind too.
  $effect(() => {
    if (tabList) tabList.scrollLeft = ((open - 1) * tabList.clientWidth) / IN_SIGHT;
  });

  /** To the tab before or after the open one, round the ends. */
  function turn(by: 1 | -1) {
    tab = tabs[(open + by + tabs.length) % tabs.length];
  }

  function teamOf(seat: number): number {
    return view.seats[seat].team;
  }

  function place(seat: number): number {
    const n = view.seats.length;
    const rival = teamOf(seat) === teamOf(first) ? 0 : n;
    return rival + ((seat - first + n) % n);
  }

  /** The arrows, Home and End move between the tabs, as in any tab list. */
  function onTabKey(e: KeyboardEvent) {
    const to = {
      ArrowRight: (open + 1) % tabs.length,
      ArrowLeft: (open - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    tab = tabs[to];
    tabList?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus({ preventScroll: true });
  }

  // Win: the four suits rain down in gold. Lose: face-down cards drift down and fade.
  const SUITS: Suit[] = ["espada", "basto", "oro", "copa"];
  const pieces = Array.from({ length: 18 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: (i * 173) % 1400,
    spin: ((i * 53) % 60) - 30,
    suit: SUITS[i % 4],
  }));
</script>

{#snippet arrow(side: "previous" | "next")}
  {@const label = t(`end.${side}`)}
  <button
    type="button"
    class="grid w-10 shrink-0 place-items-center rounded-lg text-amber-100/70 outline-none hover:bg-black/15 hover:text-amber-50 focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-inset"
    aria-label={label}
    title={label}
    onclick={() => turn(side === "next" ? 1 : -1)}
  >
    <Icon name={side === "next" ? "chevronRight" : "chevronLeft"} class="h-6 w-6" />
  </button>
{/snippet}

<div
  class="end absolute inset-0 z-50 flex items-center justify-center overflow-clip"
  data-outcome={outcome}
  data-testid="game-over"
  role="dialog"
  aria-modal="true"
  aria-label={title}
>
  <div class="veil absolute inset-0"></div>

  {#if outcome !== "neutral"}
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      {#each pieces as p, i (i)}
        <img
          class="piece absolute -top-16 {outcome === 'win' ? 'h-8 w-8' : 'w-10 rounded shadow-lg'}"
          src={outcome === "win" ? suitSrc(p.suit) : cardBack()}
          alt=""
          style="left: {p.left}%; --delay: {p.delay}ms; --spin: {p.spin}deg"
        />
      {/each}
    </div>
  {/if}

  <div
    class="panel relative flex max-h-[92%] w-[min(38rem,94%)] flex-col gap-2 rounded-3xl p-3 sm:gap-3 sm:p-6 text-amber-50 shadow-2xl"
  >
    <div class="text-center">
      <h2 class="title text-3xl font-black sm:text-4xl tracking-wide">{title}</h2>
      <p class="mt-1 font-mono text-base font-bold sm:text-2xl" data-testid="final-score">
        <span class="text-indigo-200">{view.team_names[0]} {view.score[0]}</span>
        <span class="text-amber-100/50">–</span>
        <span class="text-rose-200">{view.score[1]} {view.team_names[1]}</span>
      </p>
      {#if manos}
        <p
          class="mt-1 inline-flex items-center gap-1.5 rounded-full bg-black/25 py-0.5 pr-3 pl-0.5 text-sm font-semibold text-amber-100/90"
          title={manos.text}
          data-testid="manos"
        >
          <img src="/ui/stats/manos.svg" alt="" class="h-6 w-6" />
          {t("end.manos", { n: manos.value ?? 0 })}
        </p>
      {/if}
    </div>

    <nav class="flex flex-wrap items-center justify-center gap-2">
      <Gained id={view.id} game={view.game} />
      {#if exit?.again}
        <button
          type="button"
          class="rounded-xl bg-amber-400 px-5 py-1.5 sm:py-2 font-black text-amber-950 shadow hover:bg-amber-300"
          onclick={exit.again.go}>{t(exit.again.open ? "room.back" : "room.again")}</button
        >
      {:else}
        <a
          href={exit?.back?.href ?? newGame(view)}
          class="rounded-xl bg-amber-400 px-5 py-1.5 sm:py-2 font-black text-amber-950 shadow hover:bg-amber-300"
          >{exit?.back?.label ?? t("end.newGame")}</a
        >
      {/if}
      <a
        href="/truco"
        class="rounded-xl bg-white/15 px-5 py-1.5 sm:py-2 font-bold hover:bg-white/25"
        >{t("end.home")}</a
      >
    </nav>

    {#if players.length}
      <div class="flex shrink-0 items-stretch border-b border-amber-100/15">
        {#if carousel}{@render arrow("previous")}{/if}
        <div
          class="strip flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden motion-safe:scroll-smooth"
          role="tablist"
          tabindex="-1"
          aria-label={t("end.tabs")}
          bind:this={tabList}
          onkeydown={onTabKey}
        >
          {#each tabs as id (id)}
            <button
              type="button"
              role="tab"
              id="end-tab-{id}"
              aria-controls="end-panel-{id}"
              aria-selected={tab === id}
              aria-label={id === "general" ? t("end.general") : nameOf(id)}
              title={id === "general" ? t("end.general") : nameOf(id)}
              tabindex={tab === id ? 0 : -1}
              class="tab flex min-w-0 shrink-0 basis-1/3 snap-start flex-col items-center gap-1 rounded-t-lg border-b-2 px-1 pt-1.5 pb-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 {tab ===
              id
                ? 'border-amber-400 bg-black/25 text-amber-200'
                : 'border-transparent text-amber-100/70 hover:bg-black/15 hover:text-amber-50'}"
              onclick={() => (tab = id)}
            >
              {#if id === "general"}
                <img src="/ui/stats/manos.svg" alt="" class="h-8 w-8" />
              {:else}
                <img
                  src={avatarSrc(character(id))}
                  alt=""
                  class="h-8 w-8 rounded-full bg-amber-950 object-cover ring-2 {teamOf(id)
                    ? 'ring-rose-300'
                    : 'ring-indigo-300'}"
                />
              {/if}
              <span class="max-w-full truncate"
                >{id === "general" ? t("end.general") : nameOf(id)}</span
              >
            </button>
          {/each}
        </div>
        {#if carousel}{@render arrow("next")}{/if}
      </div>
    {/if}

    <!-- Every summary is in the page, one over the other: the panel is as tall as the tallest, so
         changing tabs moves nothing. Each scrolls by itself. -->
    <div class="panels -mx-2 grid min-h-0">
      <div class="summary p-2" {...panel("general")}>
        {#if awards.length}
          <ul
            class="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
            aria-label={t("end.facts")}
            data-testid="facts"
          >
            {#each awards as f, i (f.key)}
              <StatTile
                id="fact-{f.key}"
                medal={f.key}
                title={f.title}
                text={f.text}
                face={avatarSrc(character(f.seat!))}
                value={f.value}
                cards={f.cards}
                index={i}
              >
                <span class="max-w-full truncate text-sm font-semibold">{nameOf(f.seat!)}</span>
              </StatTile>
            {/each}
          </ul>
        {/if}
      </div>
      {#each players as p (p.seat)}
        <div class="summary p-2" {...panel(p.seat)}>
          <PlayerSummary
            summary={p}
            {average}
            name={nameOf(p.seat)}
            teamName={view.team_names[teamOf(p.seat)]}
          />
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .veil {
    animation: veil 0.6s ease-out both;
  }
  [data-outcome="win"] .veil {
    background: radial-gradient(circle at 50% 40%, rgb(251 191 36 / 0.35), rgb(10 6 3 / 0.85) 65%);
  }
  [data-outcome="lose"] .veil {
    background: radial-gradient(circle at 50% 40%, rgb(30 41 59 / 0.6), rgb(2 2 6 / 0.92) 70%);
    backdrop-filter: grayscale(0.7);
  }
  [data-outcome="neutral"] .veil {
    background: rgb(10 6 3 / 0.8);
  }
  .panel {
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--table-glass) 95%, transparent),
      color-mix(in srgb, var(--table-well) 95%, transparent)
    );
    border: 1px solid rgb(234 179 8 / 0.35);
    animation: rise 0.6s cubic-bezier(0.2, 1.3, 0.4, 1) 0.2s both;
  }
  [data-outcome="win"] .title {
    color: #fde68a;
    text-shadow:
      0 0 18px rgb(251 191 36 / 0.8),
      0 2px 0 #92400e;
    animation: glow 1.6s ease-in-out 0.8s infinite alternate;
  }
  [data-outcome="lose"] .title {
    color: #cbd5e1;
    text-shadow: 0 2px 0 #0f172a;
  }
  .piece {
    animation: fall 3.2s ease-in var(--delay) both;
  }
  [data-outcome="win"] .piece {
    filter: drop-shadow(0 0 6px rgb(251 191 36 / 0.9)) sepia(1) saturate(4) hue-rotate(-10deg);
    animation-duration: 2.6s;
    animation-iteration-count: 2;
  }
  [data-outcome="lose"] .piece {
    animation-timing-function: linear;
    animation-duration: 5s;
    opacity: 0.7;
  }
  .strip {
    scrollbar-width: none;
  }
  .panels {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
  .summary {
    grid-area: 1 / 1;
    min-height: 0;
    overflow: hidden auto;
  }
  @keyframes veil {
    from {
      opacity: 0;
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(16px) scale(0.96);
    }
  }
  @keyframes glow {
    to {
      text-shadow:
        0 0 30px rgb(251 191 36 / 1),
        0 2px 0 #92400e;
    }
  }
  @keyframes fall {
    from {
      transform: translateY(0) rotate(0deg);
      opacity: 0;
    }
    10% {
      opacity: 1;
    }
    to {
      transform: translateY(110vh) rotate(var(--spin));
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .veil,
    .panel,
    .title,
    .piece {
      animation: none !important;
    }
    .piece {
      display: none;
    }
  }
</style>
