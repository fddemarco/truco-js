<script lang="ts" generics="O extends RoomOptions">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import type { RoomOptions } from "$lib/api/client";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import BotGrid from "$lib/components/BotGrid.svelte";
  import CharacterPicker from "$lib/components/CharacterPicker.svelte";
  import WelcomeDialog from "$lib/components/WelcomeDialog.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { shownElo } from "$lib/elo";
  import { drawTeamNames } from "$lib/game";
  import { nameOfGame } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { localGamesAvailable } from "$lib/local/localTable";
  import { markerUrl } from "$lib/markers";
  import { profile } from "$lib/profile.svelte";
  import { createTable } from "$lib/table/create";
  import BotChoice from "./BotChoice.svelte";
  import type { SetupGame } from "./game";
  import { firstSeats, rollBots, withCharacter, type Seat } from "./seats";
  import SeatTile from "./SeatTile.svelte";
  import Segmented from "./Segmented.svelte";
  import SetupOptions from "./SetupOptions.svelte";
  import Sheet from "./Sheet.svelte";
  import { backSheet, closeSheets, openSheet } from "./sheets";

  // Match local, of any game: one screen, ready to start. This player against the champion
  // (or what they played last), with every bot's character drawn at random. A tap on a place
  // changes it: its character, its bot or, in a game that
  // `sharesDevice`, a person who plays on this one too.
  let { game }: { game: SetupGame<O> } = $props();

  // svelte-ignore state_referenced_locally
  const last = game.load();
  let options = $state.raw(last.options);
  let chosen = $state(last.bots); // the bot of every seat, by the menu's key
  let seats = $state<Seat[]>(firstSeats({ name: profile.name, character: profile.character }));
  /** The player has just said who they are. */
  const introduced = () =>
    (seats = withCharacter(seats, 0, profile.character).map((s, i) =>
      i ? s : { ...s, name: profile.name },
    ));
  let busy = $state(false);
  let error = $state<string | null>(null);

  onMount(() => {
    // Bring the offline table's engine now, so the game doesn't wait for it.
    void localGamesAvailable(game.id);
    game.prepare?.();
  });

  const remember = () => game.save({ options, bots: $state.snapshot(chosen) });
  function change(next: O) {
    options = next;
    remember();
  }

  const places = $derived(game.places(options));
  const teams = $derived(game.teams(options));
  const teamNames = $derived(game.teamNames?.(options));
  const rename = (names: [string, string]) => {
    if (game.renameTeams) options = game.renameTeams(options, names);
  };

  const menu = $derived(game.bots(options, true));
  /** A choice that can still sit here, else the champion. */
  const valid = (bot: string | null | undefined) => (bot && menu.card(bot) ? bot : null);
  const tableBot = $derived(valid(chosen[menu.key]) ?? menu.champion);
  const botOf = (seat: Seat) => valid(seat.bot) ?? tableBot;

  // Playing a whole team: this player has their partners' places too, whoever was there, and
  // all of them go by this player's name.
  const wholeTeam = $derived(!!game.wholeTeam?.(options));
  const mine = (i: number) => wholeTeam && i > 0 && i % 2 === 0;
  const seated = $derived(
    seats
      .slice(0, places)
      .map((s, i): Seat => (mine(i) ? { ...s, kind: "human", name: nameOf(seats[0], 0) } : s)),
  );
  const bots = $derived(seated.filter((s) => s.kind === "bot"));
  /** The bot every bot seat plays, "" while they differ. */
  const shared = $derived(
    bots.length && bots.every((s) => botOf(s) === botOf(bots[0])) ? botOf(bots[0]) : "",
  );
  const sharedMarker = $derived(shared && menu.card(shared)?.marker);
  const summary = $derived(
    shared ? menu.describe(shared) : { title: t("setup.mixedBots"), sub: "" },
  );

  function pickForAll(bot: string) {
    chosen = { ...chosen, [menu.key]: bot };
    seats = seats.map((s) => ({ ...s, bot: null }));
    remember();
  }
  const roll = () => (seats = rollBots(seats, places, menu.dice, teams && places > 2));

  // The place being changed, in the `seat` menu.
  let editing = $state(0);
  const edited = $derived(seated[editing] ?? seats[editing]);
  function edit(i: number) {
    editing = i;
    openSheet("seat");
  }
  const update = (changes: Partial<Seat>) =>
    (seats = seats.map((s, i) => (i === editing ? { ...s, ...changes } : s)));

  const nameOf = (s: Seat, i: number) =>
    s.kind === "bot"
      ? CHARACTER_NAMES[s.character]
      : s.name.trim() || (i ? t("setup.person", { n: i + 1 }) : CHARACTER_NAMES[s.character]);
  function hintOf(s: Seat): string {
    if (s.kind === "human") return t(game.sharesDevice ? "setup.sharesDevice" : "setup.yourPlace");
    const card = menu.card(botOf(s));
    return [card?.name, places === 2 && shownElo(card?.elo)].filter(Boolean).join(" · ");
  }

  async function start() {
    busy = true;
    error = null;
    const { path, body } = game.table(
      options,
      seated.map((s, i) =>
        s.kind === "human"
          ? { kind: s.kind, name: nameOf(s, i), character: s.character }
          : { ...menu.seat(botOf(s)), name: "", character: s.character },
      ),
    );
    const table = await createTable({
      path,
      body,
      people: seated.map((s, i) => (s.kind === "human" ? nameOf(s, i) : null)),
      bots: Object.fromEntries(
        body.seats.flatMap((s, i) => (s.client_bot ? [[i, s.client_bot]] : [])),
      ),
      ...(wholeTeam && { team: seated.flatMap((_, i) => (i % 2 ? [] : [i])) }),
    });
    if ("error" in table) {
      error = table.error;
      busy = false;
      return;
    }
    await goto(`/play/${table.id}`);
  }
</script>

{#if !profile.name}<WelcomeDialog onDone={introduced} />{/if}

<section
  class="theme-table table-panel -mx-2 flex min-h-[calc(100dvh-5.5rem)] max-w-5xl flex-col rounded-2xl sm:mx-auto sm:min-h-0"
>
  <header class="flex items-center gap-1 px-4 pt-3 sm:px-6 sm:pt-5">
    <a
      href="/{game.id}"
      class="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-amber-100 hover:bg-white/10"
      aria-label={t("menu.back")}><Icon name="chevronLeft" class="h-6 w-6" /></a
    >
    <div>
      <h1 class="text-2xl leading-tight font-black text-amber-50">{t("setup.local")}</h1>
      <p class="text-sm font-semibold text-amber-200">{nameOfGame(game.id)}</p>
    </div>
  </header>

  <div
    class="flex-1 gap-8 space-y-5 px-3 py-4 sm:px-6 lg:grid lg:grid-cols-[22.5rem_1fr] lg:space-y-0"
  >
    <div class="space-y-3">
      <SetupOptions {game} {options} onChange={change} local />
      {#if bots.length}
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-2xl border border-amber-100/15 bg-black/35 p-3 text-left transition hover:border-amber-300/60"
          aria-haspopup="dialog"
          data-testid="bots"
          onclick={() => openSheet("bots")}
        >
          {#if sharedMarker}
            <img src={markerUrl(sharedMarker)} alt="" class="h-11 w-11 shrink-0" />
          {:else}
            <img src="/ui/bot.svg" alt="" class="h-11 w-11 shrink-0" />
          {/if}
          <span class="min-w-0 flex-1">
            <span class="line-clamp-2 text-lg leading-tight font-bold text-amber-50"
              >{summary.title}</span
            >
            {#if summary.sub}
              <span class="block truncate text-sm text-amber-100/75">{summary.sub}</span>
            {/if}
          </span>
          <span class="shrink-0 text-2xl leading-none text-amber-100/75" aria-hidden="true">›</span>
        </button>
      {/if}
    </div>

    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-3">
        {#if teams}
          {#each [0, 1] as team (team)}
            {@const colour = team ? "text-rose-200" : "text-[#c7d2fe]"}
            {#if teamNames}
              <button
                type="button"
                class="truncate text-left font-bold hover:underline {colour}"
                title={t("play.teamNames")}
                onclick={() => openSheet("teams")}>{teamNames[team]}</button
              >
            {:else}
              <p class="font-bold {colour}">{t("setup.team", { n: team + 1 })}</p>
            {/if}
          {/each}
        {/if}
        {#each seated as seat, i (i)}
          <SeatTile
            team={teams ? (i % 2 ? 1 : 0) : null}
            name={nameOf(seat, i)}
            hint={hintOf(seat)}
            character={seat.character}
            marker={seat.kind === "bot" ? menu.card(botOf(seat))?.marker : null}
            onclick={() => edit(i)}
          />
        {/each}
      </div>
      {#if bots.length}
        <button
          type="button"
          class="flex min-h-13 w-full items-center justify-center gap-2.5 rounded-2xl border border-amber-100/15 bg-black/35 font-bold text-amber-50 transition hover:border-amber-300/60"
          onclick={roll}><Icon name="dice" class="h-6 w-6" />{t("setup.randomBots")}</button
        >
      {/if}
    </div>
  </div>

  <footer
    class="sticky bottom-0 z-10 rounded-b-2xl border-t border-amber-100/15 bg-[var(--panel-dark)] px-4 py-4 sm:flex sm:items-center sm:justify-end sm:gap-4 sm:px-6"
  >
    {#if error}<p class="mb-2 text-sm text-red-300 sm:mb-0" role="alert">{error}</p>{/if}
    <button
      type="button"
      class="min-h-14 w-full rounded-2xl bg-amber-400 px-10 text-xl font-black text-amber-950 shadow-lg transition hover:bg-amber-300 disabled:opacity-50 sm:w-72"
      disabled={busy}
      onclick={start}>{t("setup.start")}</button
    >
  </footer>
</section>

<BotChoice
  {menu}
  value={shared}
  hint={t("setup.sameBot")}
  onPick={pickForAll}
  onDice={roll}
  onBuilt={() => game.prepare?.()}
/>

{#if page.state.sheet === "seat"}
  <Sheet title={nameOf(edited, editing)} onClose={closeSheets}>
    <div class="space-y-4">
      {#if editing > 0 && game.sharesDevice && !mine(editing)}
        <Segmented
          name="kind"
          label={t("setup.whoPlays")}
          options={[
            { value: "bot", label: t("play.bot") },
            { value: "human", label: t("setup.personHere") },
          ]}
          value={edited.kind}
          onChange={(kind) => update({ kind })}
        />
      {/if}
      {#if mine(editing)}
        <p class="text-sm text-amber-100/75">{t("setup.yoursHint")}</p>
      {:else if edited.kind === "human" && editing > 0}
        <label class="block">
          <span class="mb-1 block font-bold text-amber-50">{t("play.name")}</span>
          <input
            class="input min-h-11 w-full"
            name="seat-name"
            maxlength="40"
            placeholder={nameOf({ ...edited, name: "" }, editing)}
            value={edited.name}
            oninput={(e) => update({ name: e.currentTarget.value })}
          />
        </label>
      {:else if edited.kind === "bot"}
        {@const card = menu.card(botOf(edited))}
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-xl border border-amber-100/15 bg-black/35 p-3 text-left hover:border-amber-300/60"
          aria-haspopup="dialog"
          data-testid="seat-bot"
          onclick={() => openSheet("seatBot")}
        >
          {#if card?.marker}<img src={markerUrl(card.marker)} alt="" class="h-9 w-9" />{/if}
          <span class="min-w-0 flex-1">
            <span class="block font-bold text-amber-50">{card?.name}</span>
            <span class="block truncate text-sm text-amber-100/75"
              >{[card?.sub, shownElo(card?.elo)].filter(Boolean).join(" · ")}</span
            >
          </span>
          <span class="shrink-0 text-2xl leading-none text-amber-100/75" aria-hidden="true">›</span>
        </button>
      {/if}
      <div>
        <p class="mb-1 font-bold text-amber-50">{t("play.character")}</p>
        <CharacterPicker
          value={edited.character}
          onChange={(c) => c && (seats = withCharacter(seats, editing, c))}
        />
      </div>
    </div>
  </Sheet>
{:else if page.state.sheet === "seatBot"}
  <Sheet title={nameOf(edited, editing)} wide onClose={closeSheets} onBack={backSheet}>
    <BotGrid
      groups={menu.groups(botOf(edited))}
      value={botOf(edited)}
      onPick={(bot) => {
        update({ bot });
        backSheet();
      }}
    />
  </Sheet>
{:else if page.state.sheet === "teams" && teamNames}
  <Sheet title={t("play.teamNames")} onClose={closeSheets}>
    <div class="space-y-3">
      {#each [0, 1] as team (team)}
        <input
          class="input min-h-11 w-full border-2 {team
            ? 'border-rose-400/70'
            : 'border-[#818cf8]/70'}"
          name="team-{team}"
          aria-label="{t('play.teamNames')} {team + 1}"
          maxlength="24"
          value={teamNames[team]}
          oninput={(e) => {
            const { value } = e.currentTarget;
            rename(team ? [teamNames[0], value] : [value, teamNames[1]]);
          }}
        />
      {/each}
      <button
        type="button"
        class="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-100/15 bg-black/35 font-bold text-amber-50 hover:border-amber-300/60"
        onclick={() => rename(drawTeamNames(Math.random, teamNames))}
        ><Icon name="dice" class="h-5 w-5" />{t("play.drawNames")}</button
      >
    </div>
  </Sheet>
{/if}
