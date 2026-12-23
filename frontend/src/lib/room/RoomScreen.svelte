<script lang="ts" generics="O extends RoomOptions">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import type { RoomBot, RoomOptions, RoomSeat, RoomView } from "$lib/api/client";
  import { drawBots } from "$lib/bots/dice";
  import BotGrid from "$lib/components/BotGrid.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { nameOfGame } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import BotChoice from "$lib/setup/BotChoice.svelte";
  import { partyOf, type SetupGame } from "$lib/setup/game";
  import SetupOptions from "$lib/setup/SetupOptions.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import { copyLink, shareLink } from "$lib/table/invite";
  import PlaceTile from "./PlaceTile.svelte";
  import type { RoomSession } from "./room.svelte";

  // The room of an online game, whichever it is: who is here, where they sit, and what they
  // will play. The host's screen has the same menus as Partida local, moves people with two
  // taps (or by dragging) and starts.
  interface Props {
    room: RoomSession;
    view: RoomView;
    game: SetupGame<O>;
    /** This person was in the room, or never came in: they may come back. */
    entered: boolean;
  }
  let { room, view, game, entered }: Props = $props();

  const members = $derived(view.seats);
  const host = $derived(members.find((s) => s.host));
  const at = (place: number): RoomSeat | null => members.find((s) => s.place === place) ?? null;
  const waiting = $derived(members.filter((s) => s.place === null));
  const free = $derived(Array.from({ length: view.places }, (_, i) => i).filter((p) => !at(p)));
  const bots = $derived(members.filter((s) => s.kind === "bot"));
  const nameOf = (s: RoomSeat) => s.name || t("setup.guest");

  // --- what is played ---

  const options = $derived(view.options as O);
  // svelte-ignore state_referenced_locally
  let chosen = $state(game.load().bots); // this player's own choice of bots, by the menu's key
  const remember = (next: O) => game.save({ options: next, bots: $state.snapshot(chosen) });

  function change(next: O) {
    remember(next);
    picked = null;
    void room.configure(next);
  }
  const teams = $derived(game.teams(options));
  const teamNames = $derived(
    game.teamNames?.(options) ?? [0, 1].map((n) => t("setup.team", { n: n + 1 })),
  );
  const summary = $derived.by(() => {
    const party = partyOf(options);
    const facts = [
      ...game.facts(options),
      ...(party === "off" ? [] : [`${t("play.party")}: ${t(`play.party.${party}`).toLowerCase()}`]),
    ];
    return facts.map((f) => f[0].toUpperCase() + f.slice(1)).join(" · ");
  });

  // --- the bots ---

  onMount(() => game.prepare?.());
  const menu = $derived(game.bots(options));
  const tableBot = $derived.by(() => {
    const bot = chosen[menu.key];
    return bot && menu.card(bot) ? bot : menu.champion;
  });
  /** The bot a member is, as the menus name their choices. */
  const choiceOf = (s: RoomSeat) => (s.bot ? menu.choiceOf(s.bot) : "");
  const shared = $derived(
    bots.length && !bots.every((b) => choiceOf(b) === choiceOf(bots[0]))
      ? ""
      : bots.length
        ? choiceOf(bots[0])
        : tableBot,
  );
  const botIn = (place: number, bot: string, keepFace = true): RoomBot => ({
    ...menu.seat(bot),
    name: "",
    character: keepFace ? (at(place)?.character ?? null) : null,
    place,
  });
  /** The places bots may take: the free ones and the ones they have. */
  const botPlaces = $derived([...free, ...bots.map((b) => b.place!)].sort((a, b) => a - b));
  function fill(bot: string) {
    chosen = { ...chosen, [menu.key]: bot };
    remember(options);
    void room.setBots(botPlaces.map((p) => botIn(p, bot)));
  }
  function rollBots() {
    const isBot = Array.from({ length: view.places }, (_, p) => botPlaces.includes(p));
    const drawn = drawBots(isBot, menu.dice, teams && view.places > 2);
    void room.setBots(botPlaces.map((p) => botIn(p, drawn[p]!, false)));
  }

  // --- moving people ---

  let picked = $state<string | null>(null);
  const pickedMember = $derived(members.find((s) => s.id === picked) ?? null);
  let botPlace = $state(0); // the place whose bot is being chosen

  function tap(place: number) {
    const who = at(place);
    if (pickedMember) {
      if (who?.id !== picked) void room.move(pickedMember.id, place);
      picked = null;
    } else if (who) picked = who.id;
    else {
      botPlace = place;
      openSheet("placeBot");
    }
  }
  function takeOut() {
    if (!pickedMember) return;
    void room.remove(pickedMember.id);
    picked = null;
  }

  function hintOf(who: RoomSeat | null): string {
    if (pickedMember && who?.id !== picked) return t("room.moveHere");
    if (!who) return t(room.isHost ? "room.addBot" : "room.waiting");
    if (who.kind === "bot") return menu.card(choiceOf(who))?.name ?? t("play.bot");
    if (who.id === room.me?.id) return t("setup.you");
    if (!who.online) return t("game.away");
    return t(who.host ? "room.host" : "game.online");
  }

  // --- the invitation, the countdown ---

  let copied = $state(false);
  function told(ok: boolean) {
    copied = ok;
    if (ok) setTimeout(() => (copied = false), 2500);
  }
  const url = $derived(page.url.origin + page.url.pathname);
  const invite = async () =>
    told((await shareLink(t("game.invite", { game: game.name }), url)) === "copied");
  const copy = async () => told(await copyLink(url));

  let now = $state(Date.now());
  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });
  const left = $derived(
    view.lobby_until
      ? Math.max(0, Math.floor((view.lobby_until - room.offset - now) / 1000))
      : null,
  );

  const clock = $derived(
    `${Math.floor((left ?? 0) / 60)}:${String((left ?? 0) % 60).padStart(2, "0")}`,
  );

  let starting = $state(false);
  async function start() {
    starting = true;
    await room.begin(free.map((p) => botIn(p, tableBot)));
    starting = false;
  }
  const bar =
    "flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border border-amber-100/15 bg-black/35 px-2 text-left leading-tight font-bold text-amber-50 transition hover:border-amber-300/60 disabled:opacity-40";
</script>

{#snippet inviteButtons(main: boolean)}
  <div class="flex gap-3">
    <button
      type="button"
      class="flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl text-lg font-black transition {main
        ? 'bg-amber-400 text-amber-950 shadow-lg hover:bg-amber-300'
        : 'border-2 border-amber-400/60 bg-black/35 text-amber-100 hover:border-amber-300'}"
      onclick={invite}
      ><Icon name="share" class="h-6 w-6" />{copied ? t("room.copied") : t("room.invite")}</button
    >
    <button
      type="button"
      class="flex w-14 items-center justify-center rounded-2xl border border-amber-100/15 bg-black/35 text-amber-50 hover:border-amber-300/60"
      aria-label={t("game.copyLink")}
      title={t("game.copyLink")}
      onclick={copy}><Icon name="link" class="h-6 w-6" /></button
    >
  </div>
{/snippet}

<section
  class="theme-table table-panel -mx-2 flex min-h-[calc(100dvh-5.5rem)] max-w-5xl flex-col rounded-2xl sm:mx-auto sm:min-h-0"
  data-testid="room"
>
  <header class="flex items-center gap-1 px-3 pt-3 sm:px-6 sm:pt-5">
    <a
      href="/{game.id}"
      class="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-amber-100 hover:bg-white/10"
      aria-label={t("room.leave")}><Icon name="chevronLeft" class="h-6 w-6" /></a
    >
    <div class="min-w-0 flex-1">
      <h1 class="truncate text-2xl leading-tight font-black text-amber-50">
        {host ? t("room.of", { name: nameOf(host) }) : t("room.title")}
      </h1>
      <p class="text-sm font-semibold text-amber-200">{nameOfGame(game.id)}</p>
    </div>
    {#if left !== null}
      <p
        class="shrink-0 text-sm font-semibold tabular-nums {left < 60
          ? 'text-amber-300'
          : 'text-amber-100/85'}"
        role="timer"
        aria-label={t("room.closes", { time: clock })}
      >
        <span class="max-sm:hidden">{t("room.closes", { time: clock })}</span>
        <span class="flex items-center gap-1 text-base sm:hidden"
          ><Icon name="clock" class="h-4 w-4" />{clock}</span
        >
      </p>
    {/if}
  </header>

  <div
    class="flex-1 gap-8 space-y-5 px-3 py-4 sm:px-6 lg:grid lg:grid-cols-[22.5rem_1fr] lg:space-y-0"
  >
    <div class="space-y-3">
      {#if room.isHost}
        {@render inviteButtons(free.length > 0)}
        <SetupOptions {game} {options} onChange={change} />
      {:else}
        <div class="rounded-2xl border border-amber-100/15 bg-black/35 px-4 py-3">
          <p class="text-2xl font-black text-amber-50">{game.title(options)}</p>
          <p class="text-sm font-semibold text-amber-100/85">{summary}</p>
        </div>
      {/if}
    </div>

    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-3">
        {#if teams}
          {#each teamNames as name, team (team)}
            <p class="truncate font-bold {team ? 'text-rose-200' : 'text-[#c7d2fe]'}">{name}</p>
          {/each}
        {/if}
        {#each { length: view.places }, place (place)}
          {@const who = at(place)}
          <PlaceTile
            team={teams ? (place % 2 ? 1 : 0) : null}
            {who}
            hint={hintOf(who)}
            selected={who !== null && who.id === picked}
            target={pickedMember !== null}
            onclick={room.isHost ? () => tap(place) : undefined}
            onDrop={(member) => {
              picked = null;
              void room.move(member, place);
            }}
          />
        {/each}
      </div>

      {#if waiting.length}
        <div class="flex flex-wrap items-center gap-2 text-sm">
          <span class="text-amber-100/80">{t("room.noPlace")}</span>
          {#each waiting as who (who.id)}
            <button
              type="button"
              class="min-h-10 rounded-full border px-3 font-bold text-amber-50 {who.id === picked
                ? 'border-amber-300 bg-amber-400/25'
                : 'border-amber-100/20 bg-black/35'}"
              disabled={!room.isHost}
              aria-pressed={who.id === picked}
              onclick={() => (picked = picked === who.id ? null : who.id)}>{nameOf(who)}</button
            >
          {/each}
        </div>
      {/if}

      {#if room.isHost && pickedMember}
        <div class="flex min-h-13 items-center gap-3 rounded-2xl bg-black/45 px-4" role="status">
          <p class="min-w-0 flex-1 truncate text-sm text-amber-100/90">
            {t("room.moving", { name: nameOf(pickedMember) })}
          </p>
          {#if pickedMember.kind === "bot"}
            <button
              type="button"
              class="min-h-11 font-bold text-amber-200"
              onclick={() => {
                botPlace = pickedMember!.place!;
                picked = null;
                openSheet("placeBot");
              }}>{t("setup.change")}</button
            >
          {/if}
          {#if pickedMember.id !== room.me?.id}
            <button type="button" class="min-h-11 font-bold text-rose-300" onclick={takeOut}
              >{t("room.remove")}</button
            >
          {/if}
        </div>
      {:else if room.isHost}
        <div class="grid grid-cols-2 gap-3">
          <button
            type="button"
            class={bar}
            disabled={members.length < 2}
            onclick={() => room.shuffle()}
            ><Icon name="dice" class="h-6 w-6 shrink-0" />{t(
              teams ? "room.shuffle" : "room.shufflePlaces",
            )}</button
          >
          <button
            type="button"
            class={bar}
            disabled={!botPlaces.length}
            onclick={() => openSheet("bots")}
            ><Icon name="bot" class="h-6 w-6 shrink-0" />{t(
              free.length ? "room.fill" : "room.changeBots",
            )}</button
          >
        </div>
      {:else}
        <button type="button" class={bar} onclick={invite}
          ><Icon name="share" class="h-6 w-6" />{copied
            ? t("room.copied")
            : t("room.inviteMore")}</button
        >
      {/if}
    </div>
  </div>

  <footer
    class="sticky bottom-0 z-10 rounded-b-2xl border-t border-amber-100/15 bg-[var(--panel-dark,#2a1a0e)] px-3 py-4 sm:flex sm:justify-end sm:px-6"
  >
    {#if room.isHost}
      <button
        type="button"
        class="min-h-14 w-full rounded-2xl px-6 text-xl font-black transition disabled:opacity-50 sm:w-80 {free.length
          ? 'border-2 border-amber-400/60 bg-black/40 text-amber-200 hover:border-amber-300'
          : 'bg-amber-400 text-amber-950 shadow-lg hover:bg-amber-300'}"
        disabled={starting}
        onclick={start}
        >{free.length === 1
          ? t("room.startOne")
          : free.length
            ? t("room.startWith", { n: free.length })
            : t("setup.start")}</button
      >
    {:else if room.out && entered}
      <button
        type="button"
        class="min-h-14 w-full rounded-2xl bg-amber-400 px-6 text-xl font-black text-amber-950 sm:w-80"
        onclick={() => room.enter(profile.name, profile.character)}>{t("room.enter")}</button
      >
    {:else}
      <p class="w-full py-3 text-center text-amber-100/85">
        {t(teams ? "room.hostStarts" : "room.hostStartsAlone", {
          name: host ? nameOf(host) : t("room.host"),
        })}
      </p>
    {/if}
  </footer>
</section>

{#if room.isHost}
  <BotChoice
    {menu}
    value={shared}
    hint={t("room.sameBot")}
    onPick={fill}
    onDice={rollBots}
    onBuilt={() => game.prepare?.()}
  />
  {#if page.state.sheet === "placeBot"}
    {@const there = at(botPlace)}
    <Sheet title={there ? nameOf(there) : t("room.addBot")} wide onClose={closeSheets}>
      <BotGrid
        groups={menu.groups(there ? choiceOf(there) : tableBot)}
        value={there ? choiceOf(there) : tableBot}
        onPick={(bot) => {
          void room.setBots([botIn(botPlace, bot)]);
          closeSheets();
        }}
      />
    </Sheet>
  {/if}
{/if}
