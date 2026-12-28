<script lang="ts">
  import { tick, untrack } from "svelte";
  import { pushState } from "$app/navigation";
  import { page } from "$app/state";
  import type { GameView } from "$lib/api/client";
  import { avatarSrc, characterFor } from "$lib/avatar/avatar";
  import { cardBack } from "$lib/cardBack";
  import { cardName, suitSrc, tantoCards, type Suit } from "$lib/cards";
  import { isMessageKey, t, type MessageKey } from "$lib/i18n.svelte";
  import { newGame, tableExit } from "$lib/table/exit";
  import { averageStrength, luck, signed, teamSummary } from "$lib/summary";
  import { off } from "$lib/view";
  import Gained from "$lib/achievements/Gained.svelte";
  import Icon from "./Icon.svelte";
  import SummaryTiles from "./SummaryTiles.svelte";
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
      // Luck is told against the table, as in every summary.
      const isLuck = f.key === "luckiest" || f.key === "unluckiest";
      const value =
        isLuck && f.value != null && players.length
          ? signed(luck(f.value, average))
          : (f.value ?? null);
      return [
        {
          key: f.key,
          title: t(title),
          seat,
          // the best mano and the best tanto are their cards, without a number
          value: f.cards.length ? null : value,
          cards: f.key === "best_tanto" ? tantoCards(f.cards) : f.cards,
          text: t(key, {
            name: seat !== null ? nameOf(seat) : "",
            value: value ?? "",
            mano: f.mano ?? "",
            cards: f.cards.map((c) => cardName(c.number, c.suit as Suit)).join(", "),
          }),
        },
      ];
    }),
  );
  const manos = $derived(facts.find((f) => f.key === "manos") ?? null);
  const awards = $derived(facts.filter((f) => f.key !== "manos" && f.seat !== null));

  function character(seat: number) {
    return view.seats?.[seat]?.character ?? characterFor(seat);
  }

  // Three tabs: the whole table's summary and one per team, the viewer's first (a spectator reads
  // team 0 first). A team's has a card per player, which opens that player's summary: one level
  // down, inside the same tab. Everyone can open them all.
  const first = $derived(view.me ?? 0);
  const players = $derived([...view.player_stats].sort((a, b) => place(a.seat) - place(b.seat)));
  const average = $derived(averageStrength(players));
  const teams = $derived(
    [teamOf(first), 1 - teamOf(first)].map((team) => {
      const members = players.filter((p) => teamOf(p.seat) === team);
      return { team, members, name: view.team_names[team] };
    }),
  );
  type Tab = "general" | number;
  const tabs = $derived<Tab[]>(["general", ...teams.map((x) => x.team)]);
  let tab = $state<Tab>("general");
  let seat = $state<number | null>(null);
  let tabList = $state<HTMLElement>();
  let panels = $state<HTMLElement>();

  // Each level down is a history entry (shallow routing), so going back, with the browser's
  // button or the phone's, climbs one: from a player to their team, and to the general one.
  const depth = () => (tab === "general" ? 0 : seat === null ? 1 : 2);

  function open(to: Tab, player: number | null = null) {
    const before = depth();
    tab = to;
    seat = player;
    const after = depth();
    if (after > before) pushState("", { summaryDepth: after });
    else if (after < before) history.go(after - before);
  }

  $effect(() => {
    const level = page.state.summaryDepth ?? 0;
    untrack(() => {
      if (depth() === 2 && level < 2) closePlayer();
      if (depth() === 1 && level < 1) tab = "general";
    });
  });

  // The card or the button that was pressed is switched off with its summary: the focus goes
  // to what replaces it.
  async function focus(selector: string) {
    await tick();
    panels?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }

  function openPlayer(team: number, player: number) {
    open(team, player);
    void focus(`#end-player-${player} button`);
  }

  function closePlayer() {
    const closed = seat;
    seat = null;
    void focus(`[data-player="${closed}"]`);
  }

  function leavePlayer(team: number) {
    const left = seat;
    open(team);
    void focus(`[data-player="${left}"]`);
  }

  function panel(id: Tab, player: number | null = null) {
    // With no summaries of the players there are no tabs: the general one is just the content.
    if (!players.length) return {};
    return {
      role: "tabpanel",
      id: player === null ? `end-panel-${id}` : `end-player-${player}`,
      "aria-labelledby": `end-tab-${id}`,
      ...off(tab !== id || seat !== player),
    } as const;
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
      ArrowRight: (tabs.indexOf(tab) + 1) % tabs.length,
      ArrowLeft: (tabs.indexOf(tab) - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    open(tabs[to]);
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

<!-- A player is their face alone: their name is its tooltip. -->
{#snippet face(seat: number, size: string, alt = nameOf(seat))}
  <img
    src={avatarSrc(character(seat))}
    {alt}
    title={nameOf(seat)}
    class="{size} rounded-full bg-amber-950 object-cover ring-2 {teamOf(seat)
      ? 'ring-rose-300'
      : 'ring-indigo-300'}"
  />
{/snippet}

<!-- A number of a player's card, with its medallion. -->
{#snippet mini(medal: string, value: string | number)}
  <span class="flex items-center gap-0.5">
    <img src="/ui/stats/{medal}.svg" alt={t(`statTitle.${medal}` as MessageKey)} class="h-5 w-5" />
    <span class="font-mono text-sm font-black text-amber-300">{value}</span>
  </span>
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
      <div
        class="flex shrink-0 border-b border-amber-100/15"
        role="tablist"
        tabindex="-1"
        aria-label={t("end.tabs")}
        bind:this={tabList}
        onkeydown={onTabKey}
      >
        {#each tabs as id (id)}
          {@const team = teams.find((x) => x.team === id)}
          <button
            type="button"
            role="tab"
            id="end-tab-{id}"
            aria-controls={tab === id && seat !== null ? `end-player-${seat}` : `end-panel-${id}`}
            aria-selected={tab === id}
            tabindex={tab === id ? 0 : -1}
            class="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-t-lg border-b-2 px-1 pt-1.5 pb-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-inset sm:text-sm {tab ===
            id
              ? 'border-amber-400 bg-black/25 text-amber-200'
              : 'border-transparent text-amber-100/70 hover:bg-black/15 hover:text-amber-50'}"
            onclick={() => open(id)}
          >
            {#if team}
              <span class="flex -space-x-2">
                {#each team.members as p (p.seat)}{@render face(p.seat, "h-8 w-8", "")}{/each}
              </span>
            {:else}
              <img src="/ui/stats/manos.svg" alt="" class="h-8 w-8" />
            {/if}
            <span class="max-w-full truncate">{team?.name ?? t("end.general")}</span>
          </button>
        {/each}
      </div>
    {/if}

    <!-- Every summary is in the page, one over the other: the panel is as tall as the tallest, so
         changing tabs moves nothing. Each scrolls by itself. -->
    <div class="panels -mx-2 grid min-h-0" bind:this={panels}>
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
                face={{ src: avatarSrc(character(f.seat!)), name: nameOf(f.seat!) }}
                value={f.value}
                cards={f.cards}
                index={i}
              />
            {/each}
          </ul>
        {/if}
      </div>
      {#if players.length}
        {#each teams as { team, members, name } (team)}
          <div class="summary flex flex-col gap-3 p-2" {...panel(team)}>
            {#if members.length === 1}
              <!-- Alone in the team: their numbers are the team's. -->
              <div class="flex justify-center">{@render face(members[0].seat, "h-12 w-12")}</div>
            {:else}
              <ul class="grid auto-cols-fr grid-flow-col gap-2.5">
                {#each members as p (p.seat)}
                  {@const lucky = luck(p.strength, average)}
                  <li class="min-w-0">
                    <button
                      type="button"
                      class="flex w-full flex-col items-center gap-1 rounded-2xl bg-white/10 px-1 py-2 outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-300"
                      data-player={p.seat}
                      onclick={() => openPlayer(team, p.seat)}
                    >
                      <span class="relative">
                        {@render face(p.seat, "h-12 w-12")}
                        <Icon
                          name="chevronRight"
                          class="absolute top-1/2 -right-6 h-4 w-4 -translate-y-1/2 text-amber-100/60"
                        />
                      </span>
                      <span class="flex flex-wrap justify-center gap-x-2">
                        {#if p.points != null}{@render mini("mvp", p.points)}{/if}
                        {@render mini(lucky < 0 ? "unluckiest" : "luckiest", signed(lucky))}
                        {@render mini("rondas", p.rondas)}
                      </span>
                    </button>
                  </li>
                {/each}
              </ul>
            {/if}
            <SummaryTiles id="team-{team}" summary={teamSummary(members)} {average} {name} />
          </div>
          {#if members.length > 1}
            {#each members as p (p.seat)}
              <div class="summary flex flex-col gap-3 p-2" {...panel(team, p.seat)}>
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <button
                    type="button"
                    class="flex min-w-0 items-center justify-self-start rounded-lg py-1.5 pr-2 text-sm font-semibold text-amber-100/80 outline-none hover:text-amber-50 focus-visible:ring-2 focus-visible:ring-amber-300"
                    aria-label={t("end.toTeam", { team: name })}
                    onclick={() => leavePlayer(team)}
                  >
                    <Icon name="chevronLeft" class="h-5 w-5 shrink-0" />
                    <span class="truncate">{name}</span>
                  </button>
                  {@render face(p.seat, "h-12 w-12")}
                </div>
                <SummaryTiles id="player-{p.seat}" summary={p} {average} name={nameOf(p.seat)} />
              </div>
            {/each}
          {/if}
        {/each}
      {/if}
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
