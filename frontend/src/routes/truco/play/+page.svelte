<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import {
    api,
    errorMessage,
    offline,
    type BotConfig,
    type BotPreset,
    type Format,
    type Marker,
    type RuleMode,
    type ScoringInfo,
    type SeatSetup,
  } from "$lib/api/client";
  import { avatarPortrait, CHARACTER_NAMES, CHARACTERS, type Character } from "$lib/avatar/avatar";
  import BotManager from "$lib/components/BotManager.svelte";
  import TeamBotBuilder from "$lib/components/TeamBotBuilder.svelte";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import BotGrid, { type BotGroup } from "$lib/components/BotGrid.svelte";
  import MenuList from "$lib/components/MenuList.svelte";
  import MenuRow from "$lib/components/MenuRow.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import ScoringEditor from "$lib/components/ScoringEditor.svelte";
  import { ROSTER, type RatedBot } from "$lib/bots/roster";
  import { dicePool, drawBots, drawCharacters, type BotPool } from "$lib/bots/dice";
  import Icon from "$lib/components/Icon.svelte";
  import {
    loadTeamBots,
    TEAM_CORES,
    TEAM_LAYERS,
    teamKey,
    coreMarker,
    teamPicks,
    teamRating,
    type SavedTeamBot,
  } from "$lib/bots/teams";
  import { drawTeamNames } from "$lib/game";
  import { pruneGames, saveAssisted, saveHost, saveHostedBots } from "$lib/table/storage";
  import { joinSeat } from "$lib/gameSession.svelte";
  import { localGamesAvailable } from "$lib/local/server";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import { speedOf } from "$lib/animation";
  import { scoringSetup } from "$lib/scoring";

  // Everything about a game is set here, before it starts: seats, scoring and the bots
  // themselves. None of it can change during a game. The first screen asks only what matters
  // (format and Modo Fiesta) and starts with sensible defaults; the rest is one level down,
  // each in its own page (?page=mode|seats|points|bots), so the browser's back button closes it.
  const PAGES = ["mode", "seats", "rivals", "points", "bots", "teamBots"] as const;
  type SetupPage = (typeof PAGES)[number];
  const view = $derived.by((): SetupPage | null => {
    const wanted = page.url.searchParams.get("page") ?? page.url.searchParams.get("tab");
    return PAGES.find((x) => x === wanted) ?? null;
  });
  const PAGE_TITLES: Record<SetupPage, MessageKey> = {
    mode: "play.mode",
    seats: "play.page.seats",
    points: "play.tab.points",
    bots: "play.tab.bots",
    teamBots: "play.tab.teamBots",
    rivals: "play.rivals",
  };
  // Opened from the first screen: going back is the browser's back, so history stays tidy.
  let opened = false;
  function open(p: SetupPage) {
    opened = true;
    goto(`?page=${p}`);
  }
  function close() {
    if (opened) history.back();
    else goto("/truco/play", { replaceState: true });
    opened = false;
  }

  /** Formats in the order offered. */
  const FORMATS: { id: Format; vs: string }[] = [
    { id: "reglamento", vs: "3 v 3" },
    { id: "redonda", vs: "3 v 3" },
    { id: "parejas", vs: "2 v 2" },
    { id: "pica_pica", vs: "1 v 1" },
  ];

  let scoringInfo = $state<ScoringInfo | null>(null);

  let presets = $state<BotPreset[]>([]);
  let saved = $state<BotConfig[]>([]);
  let mode = $state<RuleMode>("strict");
  // Modo Fiesta (docs/party-mode.md): either mode, played by server bots.
  const PARTY_LEVELS = ["off", "suave", "normal", "caos"] as const;
  let partyLevel = $state<(typeof PARTY_LEVELS)[number]>("off");
  const partyOn = $derived(partyLevel !== "off");
  // reglamento and redonda: three against three; parejas: two against two; pica_pica: one
  // against one.
  let format = $state<Format>("reglamento");
  const players = $derived(format === "pica_pica" ? 2 : format === "parejas" ? 4 : 6);
  // Online unless a link asks for ?where=local.
  let where = $state<"local" | "online">(
    page.url.searchParams.get("where") === "local" ? "local" : "online",
  );
  let error = $state<string | null>(null);
  let busy = $state(false);

  interface Row {
    kind: "human" | "bot";
    name: string;
    character: Character | ""; // "" = automatic
    // "preset:<key>", "saved:<id>", "rated:<roster key>" (strict pica-pica), or a team bot
    // (strict parejas and redonda): "team:<core>@<layer>" or "teamsaved:<builder id>".
    bot: string;
  }
  // Seat 1 is this player, with their profile; bots play as their character by default.
  let rows = $state<Row[]>(
    Array.from({ length: 6 }, (_, i) => ({
      kind: i === 0 ? "human" : "bot",
      name: i === 0 ? profile.name : "",
      character: i === 0 ? profile.character : "",
      bot: "preset:prolijo",
    })),
  );
  let teamNames = $state<[string, string]>(drawTeamNames());
  /** Characters picked by another row, not offered again. */
  const takenBy = (i: number) =>
    seated.flatMap((r, j) => (j !== i && r.character ? [r.character] : []));

  async function loadSaved() {
    // Offline, no saved bots: the presets and the browser's bots still play.
    saved = (await api.GET("/api/bots").catch(() => null))?.data ?? [];
    // A deleted saved bot can't stay on a seat: back to the default preset.
    for (const row of rows)
      if (row.bot.startsWith("saved:") && !saved.some((b) => `saved:${b.id}` === row.bot))
        row.bot = "preset:prolijo";
  }

  onMount(async () => {
    // Offline, the presets and canto points come from the offline table ($lib/api/client).
    const [p, sc] = await Promise.all([
      api.GET("/api/bots/presets").catch(() => null),
      api.GET("/api/games/scoring").catch(() => null),
      loadSaved(),
    ]);
    loadTeam();
    // Start the offline table's engine now, so the first game doesn't wait for it.
    void localGamesAvailable();
    presets = p?.data ?? [];
    scoringInfo = sc?.data ?? null;
  });

  // The seats of this format: all six, the first four two against two, or the first two.
  const seated = $derived(rows.slice(0, players));
  const humans = $derived(seated.flatMap((r, i) => (r.kind === "human" ? [i] : [])));
  const seatsSummary = $derived(
    t("play.seatsSummary", {
      where: t(`play.whereShort.${where}`),
      humans: humans.length,
      bots: seated.length - humans.length,
    }),
  );

  // Rated bots run on the bots' sim, which plays strict one against one: offered only there.
  const ratedAllowed = $derived(format === "pica_pica" && mode === "strict");
  function ratedLabel(b: RatedBot): string {
    const name = b.level
      ? `${b.label[i18n.locale]} (${b.level[i18n.locale]})`
      : b.label[i18n.locale];
    return t("play.ratedBot", { name, elo: b.elo });
  }
  const TIERS_DOWN = ["high", "medium", "low"] as const;
  const ratedSeats = $derived(
    ratedAllowed
      ? seated.flatMap((r, i) => (r.kind === "bot" && r.bot.startsWith("rated:") ? [i] : []))
      : [],
  );

  // Leaving strict pica-pica: rated bots go back to the default preset.
  $effect(() => {
    if (ratedAllowed) return;
    for (const row of rows) if (row.bot.startsWith("rated:")) row.bot = "preset:prolijo";
  });

  // Team bots (bots/teams.ts) play strict parejas and redonda from this browser: a few
  // suggested combinations and the ones built here (kept 30 days).
  const teamAllowed = $derived((format === "parejas" || format === "redonda") && mode === "strict");
  const TEAM_SUGGESTED = [
    ["sheriff", "live"],
    ["sheriff", "socio"],
    ["prolijo", "socio"],
    ["prolijo", "alone"],
  ] as const;
  let teamSaved = $state<SavedTeamBot[]>([]);
  function loadTeam() {
    teamSaved = loadTeamBots();
    for (const row of rows)
      if (
        row.bot.startsWith("teamsaved:") &&
        !teamSaved.some((b) => `teamsaved:${b.id}` === row.bot)
      )
        row.bot = "preset:prolijo";
  }
  function teamName(core: string, layer: string): string {
    const c = TEAM_CORES.find((x) => x.key === core)?.label[i18n.locale] ?? core;
    const l = TEAM_LAYERS.find((x) => x.key === layer)?.label[i18n.locale] ?? layer;
    return `${c} · ${l}`;
  }
  /** The name with its Elo in this format, for the seats' lists. */
  function teamLabel(core: string, layer: string): string {
    const fmt = format === "parejas" ? "parejas" : "redonda";
    const elo = teamRating(teamKey(core, layer), fmt)?.elo;
    return elo ? `${teamName(core, layer)} · ${elo}` : teamName(core, layer);
  }

  /** The `client_bot` key of a row's team bot, or null. */
  function teamBotOf(row: Row): string | null {
    if (!teamAllowed || row.kind !== "bot") return null;
    if (row.bot.startsWith("team:")) return row.bot;
    if (row.bot.startsWith("teamsaved:")) {
      const b = teamSaved.find((x) => `teamsaved:${x.id}` === row.bot);
      return b ? teamKey(b.core, b.layer) : null;
    }
    return null;
  }
  /** The marker a row's bot wears: a saved bot's or a built team bot's. */
  function markerOf(row: Row): Marker | null {
    if (row.kind !== "bot") return null;
    if (ratedAllowed && row.bot.startsWith("rated:"))
      return ROSTER.find((b) => `rated:${b.key}` === row.bot)?.marker ?? null;
    if (teamAllowed && row.bot.startsWith("team:"))
      return coreMarker(splitKey(row.bot)[0]) as Marker | null;
    if (row.bot.startsWith("saved:"))
      return saved.find((b) => `saved:${b.id}` === row.bot)?.marker ?? null;
    if (teamAllowed && row.bot.startsWith("teamsaved:")) {
      const b = teamSaved.find((x) => `teamsaved:${x.id}` === row.bot);
      return b ? (b.marker ?? (coreMarker(b.core) as Marker | null)) : null;
    }
    return null;
  }
  const teamSeats = $derived(seated.flatMap((r, i) => (teamBotOf(r) ? [i] : [])));

  // The strongest bots the format allows, the default for bot seats: the top rated bot in
  // strict pica-pica, the strongest fair team bot in strict parejas and redonda (note 0060).
  const strongDefault = $derived(
    ratedAllowed && ROSTER.length
      ? `rated:${ROSTER[0].key}`
      : teamAllowed
        ? (teamPicks(format === "parejas" ? "parejas" : "redonda")[0]?.key ??
          teamKey("sheriff", "live"))
        : null,
  );
  // Entering such a format: bot seats still on the default preset take the strong default (a
  // seat changed by hand keeps its bot).
  $effect(() => {
    const strong = strongDefault;
    if (!strong) return;
    untrack(() => {
      for (const row of rows)
        if (row.kind === "bot" && row.bot === "preset:prolijo") row.bot = strong;
    });
  });
  // The dice: every bot seat gets a bot drawn from everything the format seats (Modo Fiesta:
  // server bots only) and a free character; a person's chosen character is kept. Each roll
  // draws again, so bot matches don't repeat.
  const dicePoolKind = $derived<BotPool>(
    partyOn ? "classic" : ratedAllowed ? "rated" : teamAllowed ? "team" : "classic",
  );
  function rollDice() {
    const bots = drawBots(
      seated.map((r) => r.kind === "bot"),
      dicePool(
        dicePoolKind,
        presets.map((p) => p.key),
      ),
      dicePoolKind === "team",
    );
    const kept = seated.flatMap((r) => (r.kind === "human" && r.character ? [r.character] : []));
    const characters = drawCharacters(
      CHARACTERS.filter((c) => !kept.includes(c)),
      bots.filter(Boolean).length,
    );
    seated.forEach((row, i) => {
      const bot = bots[i];
      if (!bot) return;
      row.bot = bot;
      row.character = characters.pop() ?? "";
    });
  }

  // The first screen's bot choice: every bot seat at once ("" while they differ).
  const botSeats = $derived(seated.filter((r) => r.kind === "bot"));
  const allBots = $derived(
    botSeats.length && botSeats.every((r) => r.bot === botSeats[0].bot) ? botSeats[0].bot : "",
  );
  function setAllBots(bot: string) {
    if (bot) for (const row of seated) if (row.kind === "bot") row.bot = bot;
  }

  // The bot picker: a grid ordered by Elo, in groups by title (the builds made here first).
  const TIER_TITLES = {
    high: "play.tierTitle.high",
    medium: "play.tierTitle.medium",
    low: "play.tierTitle.low",
  } as const;
  function splitKey(key: string): [string, string] {
    const [core, layer] = key.slice("team:".length).split("@");
    return [core, layer];
  }
  const pickerGroups = $derived.by((): BotGroup[] => {
    const loc = i18n.locale;
    const groups: BotGroup[] = [];
    if (ratedAllowed) {
      for (const tier of TIERS_DOWN)
        groups.push({
          title: t(TIER_TITLES[tier]),
          tone: tier,
          bots: ROSTER.filter((b) => b.tier === tier).map((b) => ({
            value: `rated:${b.key}`,
            name: b.label[loc],
            sub: b.level?.[loc],
            elo: b.elo,
            marker: b.marker,
          })),
        });
    }
    if (teamAllowed) {
      const fmt = format === "parejas" ? "parejas" : "redonda";
      const card = (key: string) => {
        const [core, layer] = splitKey(key);
        return {
          name: TEAM_CORES.find((c) => c.key === core)?.label[loc] ?? core,
          sub: TEAM_LAYERS.find((l) => l.key === layer)?.label[loc] ?? layer,
          elo: teamRating(key, fmt)?.elo,
          marker: coreMarker(core) as Marker | null,
        };
      };
      groups.push({
        title: t("play.teamBotsSaved"),
        tone: "plain",
        bots: teamSaved
          .map((b) => {
            const key = teamKey(b.core, b.layer);
            return {
              ...card(key),
              value: `teamsaved:${b.id}`,
              name: b.name,
              sub: teamName(b.core, b.layer),
              marker: b.marker ?? (coreMarker(b.core) as Marker | null),
            };
          })
          .sort((a, b) => (b.elo ?? 0) - (a.elo ?? 0)),
      });
      // The picks, and any other combination a seat plays now (so the choice shows).
      const picks = teamPicks(fmt);
      for (const row of seated) {
        const rated = row.bot.startsWith("team:") ? teamRating(row.bot, fmt) : null;
        if (rated && !picks.some((p) => p.key === row.bot)) picks.push({ key: row.bot, rated });
      }
      picks.sort((a, b) => b.rated.elo - a.rated.elo);
      for (const tier of TIERS_DOWN)
        groups.push({
          title: t(TIER_TITLES[tier]),
          tone: tier,
          bots: picks
            .filter((p) => p.rated.tier === tier)
            .map((p) => ({ ...card(p.key), value: p.key })),
        });
    }
    groups.push({
      title: t("play.serverBots"),
      tone: "plain",
      bots: [
        ...presets.map((p) => ({ value: `preset:${p.key}`, name: p.name })),
        ...saved.map((b) => ({ value: `saved:${b.id}`, name: b.name, marker: b.marker })),
      ],
    });
    return groups;
  });
  const chosenCard = $derived(
    allBots ? pickerGroups.flatMap((g) => g.bots).find((b) => b.value === allBots) : undefined,
  );
  const rivalsSummary = $derived(
    !botSeats.length
      ? t("play.rivalsNone")
      : chosenCard
        ? chosenCard.elo
          ? `${chosenCard.name}${chosenCard.sub ? ` · ${chosenCard.sub}` : ""} · ${t("play.elo", { elo: chosenCard.elo })}`
          : chosenCard.name
        : t("play.rivalsMixed"),
  );

  // Leaving strict parejas and redonda: team bots go back to the default preset.
  $effect(() => {
    if (teamAllowed) return;
    for (const row of rows) if (row.bot.startsWith("team")) row.bot = "preset:prolijo";
  });

  function setup(row: Row): SeatSetup {
    const character = row.character || null;
    const none = { bot_id: null, bot_preset: null, client_bot: null };
    if (row.kind === "human") return { kind: "human", name: row.name, character, ...none };
    // Modo Fiesta has no client-side bots yet: they sit as the default preset.
    const team = partyOn ? null : teamBotOf(row);
    if (team) {
      const marker = markerOf(row);
      return { kind: "client_bot", name: row.name, character, ...none, client_bot: team, marker };
    }
    const [kind, id] = row.bot.split(":");
    if (kind === "rated" && ratedAllowed && !partyOn) {
      const marker = markerOf(row);
      return { kind: "client_bot", name: row.name, character, ...none, client_bot: id, marker };
    }
    if (kind === "saved")
      return { kind: "bot", name: row.name, character, ...none, bot_id: Number(id) };
    // A rated bot outside strict pica-pica plays as the default preset.
    const preset = kind === "preset" ? id : "prolijo";
    return { kind: "bot", name: row.name, character, ...none, bot_preset: preset };
  }

  // Everyone who plays is on this device (local multiplayer, or one human against bots).
  const allHere = $derived(where === "local" || humans.length === 1);

  /** The saved bots seated, for an offline game (the server can't be asked for them). */
  function savedBots(): Record<number, Omit<BotConfig, "id">> {
    const ids = new Set(
      seated.flatMap((r) => (r.kind === "bot" && r.bot.startsWith("saved:") ? [r.bot] : [])),
    );
    return Object.fromEntries(
      saved.filter((b) => ids.has(`saved:${b.id}`)).map(({ id, ...bot }) => [id, bot] as const),
    );
  }

  async function start() {
    if (!humans.length) {
      error = t("play.needHuman");
      return;
    }
    busy = true;
    error = null;
    const names = teamNames.map((n) => n.trim());
    const body = {
      mode,
      format,
      seats: seated.map(setup),
      team_names: names.every(Boolean) ? names : null,
      scoring: scoringSetup(profile.scoring),
      speed: speedOf(profile.timing),
      party: partyLevel !== "off" ? { intensity: partyLevel } : null,
    };
    // Every human on this device: the game runs in this browser, offline. Online games, or
    // a browser that can't, go through the server.
    let created = null;
    if (allHere && (await localGamesAvailable())) {
      const withBots = { ...body, saved_bots: savedBots() } as typeof body;
      created = await api.POST("/api/games", { body: withBots, ...offline }).catch(() => null);
      if (created?.error) created = null;
    }
    created ??= await api.POST("/api/games", { body }).catch(() => null);
    if (!created || created.error || !created.data) {
      error = created ? errorMessage(created.error) : t("play.noServer");
      busy = false;
      return;
    }
    const id = created.data.id;
    pruneGames();
    saveHost(id, created.data.host_token);
    if (ratedAllowed && !partyOn && profile.whispers) saveAssisted(id, "whisper");
    // This browser plays the rated and team bots: keep their seats' tokens.
    const tokens = created.data.bot_tokens ?? {};
    const hosted = (i: number) => teamBotOf(rows[i]) ?? rows[i].bot.slice("rated:".length);
    saveHostedBots(
      id,
      Object.fromEntries(
        [...ratedSeats, ...teamSeats].flatMap((i) =>
          tokens[i] ? [[i, { token: tokens[i], name: hosted(i) }]] : [],
        ),
      ),
    );
    // Local: this device takes every human seat. Online: only the first one; the others join
    // from the link, in the lobby. If a join fails the game still opens: the lobby can retry.
    for (const seat of where === "local" ? humans : humans.slice(0, 1)) {
      const joined = await joinSeat(id, seat, rows[seat].name).catch(() => null);
      if (!joined || "error" in joined) {
        error = joined ? joined.error : t("game.offline");
        break;
      }
    }
    await goto(`/play/${id}`);
  }
</script>

{#snippet rivalsLead()}
  <span class="relative shrink-0">
    <span
      class="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-600"
    >
      <img src="/ui/bot.svg" alt="" class="h-7 w-7" />
    </span>
    <MarkerBadge marker={chosenCard?.marker} class="-top-1 -left-1 h-5 w-5" />
  </span>
{/snippet}

{#snippet strongOptions()}
  {#if teamAllowed}
    <optgroup label={t("play.teamBotsGroup")}>
      {#each TEAM_SUGGESTED as [c, l] (`${c}@${l}`)}
        <option value={teamKey(c, l)}>{teamLabel(c, l)}</option>
      {/each}
    </optgroup>
    {#if teamSaved.length}
      <optgroup label={t("play.teamBotsSaved")}>
        {#each teamSaved as b (b.id)}
          <option value="teamsaved:{b.id}">{b.name}</option>
        {/each}
      </optgroup>
    {/if}
  {/if}
  {#if ratedAllowed}
    {#each TIERS_DOWN as tier (tier)}
      <optgroup label={t(`play.tier.${tier}`)}>
        {#each ROSTER.filter((b) => b.tier === tier) as b (b.key)}
          <option value="rated:{b.key}">{ratedLabel(b)}</option>
        {/each}
      </optgroup>
    {/each}
  {/if}
{/snippet}

<section class="theme-table table-panel mx-auto max-w-4xl space-y-6 rounded-2xl p-4 sm:p-6">
  {#if view}
    <PageHeader title={t(PAGE_TITLES[view])} onBack={close} backLabel={t("play.title")} />

    {#if view === "points"}
      {#if scoringInfo}
        <ScoringEditor
          info={scoringInfo}
          value={profile.scoring}
          onChange={(scoring) => updateProfile({ scoring })}
        />
      {:else}
        <p class="text-sm text-amber-100/70">…</p>
      {/if}
    {:else if view === "bots"}
      <BotManager onChange={loadSaved} />
    {:else if view === "rivals"}
      <p class="text-sm text-amber-100/80" data-testid="rivals-hint">
        {#if ratedAllowed}{t("play.rivalsRatedHint")}
        {:else if teamAllowed}{t("play.rivalsTeamHint")}
        {:else}{t(mode === "strict" ? "play.rivalsWhere.format" : "play.rivalsWhere.mode")}{/if}
      </p>
      {#if botSeats.length}
        <BotGrid groups={pickerGroups} value={allBots} onPick={setAllBots} />
      {:else}
        <p class="text-sm text-amber-100/70">{t("play.rivalsNone")}</p>
      {/if}
    {:else if view === "teamBots"}
      <TeamBotBuilder onChange={loadTeam} />
    {:else if view === "mode"}
      <fieldset>
        <legend class="sr-only">{t("play.mode")}</legend>
        <div class="grid gap-2 sm:grid-cols-2">
          {#each ["strict", "interactive"] as const as m (m)}
            <label
              class="flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition hover:border-amber-300/60 {mode ===
              m
                ? 'border-amber-400 bg-amber-400/15'
                : 'border-amber-100/15 bg-black/20'}"
            >
              <input class="mt-1" type="radio" name="mode" value={m} bind:group={mode} />
              <span>
                <span class="block font-bold text-amber-50">{t(`play.modeTitle.${m}`)}</span>
                <span class="block text-xs text-amber-100/70">{t(`play.mode.${m}`)}</span>
              </span>
            </label>
          {/each}
        </div>
      </fieldset>
    {:else}
      <fieldset class="space-y-2 text-sm">
        <legend class="mb-1 font-semibold">{t("play.where")}</legend>
        {#each ["online", "local"] as const as w (w)}
          <label class="flex min-h-10 items-center gap-2">
            <input type="radio" name="where" value={w} bind:group={where} />
            {t(`play.${w}`)}
          </label>
        {/each}
      </fieldset>

      <fieldset class="text-sm">
        <legend class="mb-1 font-semibold">{t("play.teamNames")}</legend>
        <div class="flex flex-wrap items-center gap-2">
          {#each [0, 1] as team (team)}
            <input
              class="input max-w-52 border-2 {team ? 'border-rose-400/70' : 'border-[#818cf8]/70'}"
              name="team-{team}"
              maxlength="24"
              bind:value={teamNames[team]}
            />
          {/each}
          <button
            type="button"
            class="btn min-h-9"
            title={t("play.drawNames")}
            aria-label={t("play.drawNames")}
            onclick={() => (teamNames = drawTeamNames(Math.random, teamNames))}>🎲</button
          >
        </div>
      </fieldset>

      <!-- One card per seat: a row on wide screens, stacked on narrow ones. -->
      <ol class="space-y-2" aria-label={t("play.seat")}>
        {#each seated as row, i (i)}
          <li
            class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-lg border-l-4 p-2 sm:grid-cols-[auto_auto_7rem_1fr_1fr_1fr] {i %
            2
              ? 'border-l-rose-400 bg-rose-400/10'
              : 'border-l-[#818cf8] bg-[#818cf8]/10'}"
            title={teamNames[i % 2]}
          >
            <span
              class="hidden w-5 text-center font-semibold sm:block {i % 2
                ? 'text-rose-200'
                : 'text-[#c7d2fe]'}">{i + 1}</span
            >
            <!-- the character's face (a "?" until one is picked), a robot for a bot -->
            <div class="relative h-11 w-11" data-testid="seat-face-{i}">
              {#if row.character}
                <img
                  class="h-11 w-11 rounded-full bg-black/20 object-cover ring-2 ring-amber-100/30"
                  src={avatarPortrait(row.character)}
                  alt={CHARACTER_NAMES[row.character]}
                />
              {:else}
                <span
                  class="flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-amber-100/30 text-lg font-bold text-amber-100/50"
                  aria-label={t("play.anyCharacter")}>?</span
                >
              {/if}
              {#if row.kind === "bot"}
                <img
                  class="absolute -right-1.5 -bottom-1.5 h-6 w-6"
                  src="/ui/bot.svg"
                  alt={t("play.bot")}
                  title={t("play.bot")}
                  data-testid="seat-bot-{i}"
                />
                <MarkerBadge marker={markerOf(row)} class="-top-1.5 -left-1.5 h-6 w-6" />
              {/if}
            </div>
            <select
              class="input"
              name="kind-{i}"
              aria-label="{t('play.seat')} {i + 1}"
              bind:value={row.kind}
            >
              <option value="human">{t("play.human")}</option>
              <option value="bot">{t("play.bot")}</option>
            </select>
            <input
              class="input col-span-2 sm:col-span-1"
              name="name-{i}"
              maxlength="40"
              aria-label={t("play.name")}
              placeholder={row.kind === "bot" && row.character
                ? CHARACTER_NAMES[row.character]
                : t("play.name")}
              bind:value={row.name}
            />
            <select
              class="input col-span-2 sm:col-span-1"
              name="character-{i}"
              aria-label={t("play.character")}
              bind:value={row.character}
            >
              <option value="">{t("play.anyCharacter")}</option>
              {#each CHARACTERS as c (c)}
                <option value={c} disabled={takenBy(i).includes(c)}>{CHARACTER_NAMES[c]}</option>
              {/each}
            </select>
            {#if row.kind === "bot"}
              <select
                class="input col-span-2 sm:col-span-1"
                name="bot-{i}"
                aria-label={t("play.bot")}
                bind:value={row.bot}
              >
                {@render strongOptions()}
                <optgroup label={t("play.serverBots")}>
                  {#each presets as p (p.key)}
                    <option value="preset:{p.key}">{p.name}</option>
                  {/each}
                  {#each saved as b (b.id)}
                    <option value="saved:{b.id}">{b.name}</option>
                  {/each}
                </optgroup>
              </select>
            {/if}
          </li>
        {/each}
      </ol>
      {#if ratedSeats.length}
        <p class="text-xs text-amber-100/70">{t("play.ratedOnly")}</p>
      {/if}
      {#if teamSeats.length}
        <p class="text-xs text-amber-100/70">{t("play.teamOnly")}</p>
      {/if}
    {/if}

    <div class="border-t border-amber-100/15 pt-4">
      <button
        type="button"
        class="rounded-xl bg-amber-400 px-6 py-2.5 font-black text-amber-950 shadow-lg hover:bg-amber-300"
        onclick={close}>{t("play.done")}</button
      >
    </div>
  {:else}
    <PageHeader title={t("play.title")} intro={t("play.intro")} back="/truco" backLabel="Truco" />

    <fieldset>
      <legend class="mb-2 text-sm font-semibold">{t("play.format")}</legend>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {#each FORMATS as f (f.id)}
          {@const chosen = f.id === format}
          <label
            class="relative flex min-h-28 cursor-pointer flex-col rounded-xl border-2 p-3 transition hover:border-amber-300/60 {chosen
              ? 'border-amber-400 bg-amber-400/15'
              : 'border-amber-100/15 bg-black/20'}"
          >
            <input class="sr-only" type="radio" name="format" value={f.id} bind:group={format} />
            <span class="text-xs font-bold tracking-wider text-amber-100/60">{f.vs}</span>
            <span class="mt-1 text-lg leading-tight font-black text-amber-50"
              >{t(`play.formatTitle.${f.id}`)}</span
            >
            <span class="mt-1 text-xs text-amber-100/70">{t(`play.format.${f.id}`)}</span>
            {#if mode === "strict" && f.id !== "reglamento"}
              <span
                class="mt-auto self-start rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200"
                >{t(f.id === "pica_pica" ? "play.badge.rated" : "play.badge.team")}</span
              >
            {/if}
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset data-testid="party-setup">
      <legend class="mb-1 text-sm font-semibold">{t("play.party")}</legend>
      <p class="mb-2 text-xs text-amber-100/70">{t("play.party.intro")}</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {#each PARTY_LEVELS as level (level)}
          <label
            class="flex cursor-pointer flex-col rounded-xl border-2 p-2.5 transition hover:border-amber-300/60 {partyLevel ===
            level
              ? 'border-amber-400 bg-amber-400/15'
              : 'border-amber-100/15 bg-black/20'}"
          >
            <input
              class="sr-only"
              type="radio"
              name="party"
              value={level}
              bind:group={partyLevel}
            />
            <span class="font-bold text-amber-50">{t(`play.party.${level}`)}</span>
            <span class="text-xs text-amber-100/70">{t(`play.party.${level}Hint`)}</span>
          </label>
        {/each}
      </div>
      {#if partyOn && (ratedSeats.length || teamSeats.length)}
        <p class="mt-2 text-xs text-amber-200">{t("play.party.noClientBots")}</p>
      {/if}
    </fieldset>

    <MenuList title={t("play.options")}>
      <MenuRow
        title={t("play.mode")}
        hint={t(`play.modeTitle.${mode}`)}
        icon="controls"
        onclick={() => open("mode")}
      />
      <MenuRow
        title={t("play.rivals")}
        hint={rivalsSummary}
        onclick={() => open("rivals")}
        lead={rivalsLead}
      />
      {#if ratedAllowed}
        <MenuRow
          title={t("play.whispers")}
          hint={profile.whispers ? t("play.whispersOn") : t("play.whispersOff")}
          icon="bot"
          onclick={() => updateProfile({ whispers: !profile.whispers })}
        />
      {/if}
      <MenuRow
        title={t("play.page.seats")}
        hint={seatsSummary}
        icon="users"
        onclick={() => open("seats")}
      />
      <MenuRow
        title={t("play.tab.points")}
        hint={t("play.summary", { target: profile.scoring.target })}
        icon="trophy"
        onclick={() => open("points")}
      />
      <MenuRow
        title={t("play.tab.bots")}
        hint={saved.length ? t("play.botsSummary", { n: saved.length }) : t("play.botsPresetsOnly")}
        icon="bot"
        onclick={() => open("bots")}
      />
      <MenuRow
        title={t("play.tab.teamBots")}
        hint={teamSaved.length
          ? t("play.teamBotsSummary", { n: teamSaved.length })
          : t("play.teamBotsNone")}
        icon="users"
        onclick={() => open("teamBots")}
      />
    </MenuList>

    <div
      class="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap items-center gap-3 border-t border-amber-100/15 bg-[#2a1a0e]/90 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:backdrop-blur-none"
    >
      <button
        class="min-w-0 flex-1 rounded-xl bg-amber-400 px-6 py-3 text-lg font-black text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:opacity-50 sm:flex-none"
        type="button"
        disabled={busy}
        onclick={start}>{t("play.create")}</button
      >
      <button
        type="button"
        class="flex items-center gap-2 self-stretch rounded-xl border-2 border-amber-300/60 px-4 font-bold text-amber-100 transition hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-400/15 disabled:opacity-50"
        title={t("play.diceHint")}
        aria-label={t("play.diceHint")}
        disabled={busy || !botSeats.length}
        onclick={rollDice}
      >
        <Icon name="dice" class="h-6 w-6" />
        <span class="hidden sm:inline">{t("play.dice")}</span>
      </button>
      {#if error}<p class="text-sm text-red-300" role="alert">{error}</p>{/if}
    </div>
  {/if}
</section>
