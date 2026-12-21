<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { choiceGroups } from "$lib/chinchon/bots/roster";
  import {
    DECKS,
    LEVELS,
    LIMITS,
    type ChinchonCreate,
    type ChinchonLevel,
  } from "$lib/chinchon/types";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import SeatBotGrid from "$lib/components/SeatBotGrid.svelte";
  import SeatBots from "$lib/components/SeatBots.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { localGamesAvailable } from "$lib/local/server";
  import { profile } from "$lib/profile.svelte";
  import { createTable } from "$lib/table/create";
  import PartySetup, { type PartyLevel } from "$lib/table/PartySetup.svelte";
  import { levelChoice, parseChoice } from "$lib/table/roster";

  // A new chinchón partida: 2 to 4 players (you first, then bots: a server level, or a rated
  // bot this browser plays, from the grid at `?bots=<seat>`), the deck, the limit and the
  // options. Every human on this device: the game runs in this browser, offline.
  interface Row {
    kind: "human" | "bot";
    name: string;
    bot: string; // a choice: `level:<level>` or `bot:<name>` ($lib/table/roster)
  }

  const MAX = 4;
  let deck = $state<ChinchonCreate["deck"]>(50);
  let limit = $state<ChinchonCreate["limit"]>(100);
  let menosDiez = $state(true);
  let reenganche = $state(false);
  let assisted = $state(false);
  // Modo Fiesta: server bots only, so a browser bot sits as the difícil level.
  let partyLevel = $state<PartyLevel>("off");
  const partyOn = $derived(partyLevel !== "off");
  let where = $state<"local" | "online">("local");
  let rows = $state<Row[]>([
    { kind: "human", name: profile.name, bot: levelChoice("normal") },
    { kind: "bot", name: "", bot: levelChoice("normal") },
    { kind: "bot", name: "", bot: levelChoice("normal") },
  ]);
  let busy = $state(false);
  let error = $state<string | null>(null);

  const humans = $derived(rows.flatMap((r, i) => (r.kind === "human" ? [i] : [])));
  const allHere = $derived(where === "local" || humans.length === 1);
  const botName = (name: string) =>
    (LEVELS as readonly string[]).includes(name)
      ? t(`chinchon.level.${name}` as MessageKey)
      : t(`chinchon.bot.${name}` as MessageKey);
  const groups = $derived(choiceGroups(botName));
  // The bot grid for one seat, one level down (the browser's back returns).
  const picking = $derived(Number(page.url.searchParams.get("bots") ?? -1));

  const browserBots = $derived(rows.some((r) => r.kind === "bot" && "bot" in parseChoice(r.bot)));

  function seatFor(r: Row, i: number): ChinchonCreate["seats"][number] {
    if (r.kind === "human")
      return { kind: "human", name: r.name, character: i === 0 ? profile.character : null };
    const choice = parseChoice(r.bot);
    if ("bot" in choice)
      return partyOn
        ? { kind: "bot", level: "dificil" }
        : { kind: "client_bot", client_bot: choice.bot };
    return { kind: "bot", level: choice.level as ChinchonLevel };
  }

  $effect(() => void localGamesAvailable()); // start the offline engine now

  function add() {
    if (rows.length < MAX) rows.push({ kind: "bot", name: "", bot: levelChoice("normal") });
  }

  async function start() {
    if (!humans.length) {
      error = t("chinchon.needHuman");
      return;
    }
    busy = true;
    error = null;
    const body: ChinchonCreate = {
      deck,
      limit,
      menos_diez: menosDiez,
      reenganche,
      assisted,
      party: partyOn ? { intensity: partyLevel as Exclude<PartyLevel, "off"> } : null,
      seats: rows.map(seatFor),
    };
    const made = await createTable({
      path: "/api/chinchon",
      body,
      people: rows.map((r) => (r.kind === "human" ? r.name : null)),
      where,
      bots: Object.fromEntries(
        rows.flatMap((r, i) => {
          const choice = parseChoice(r.bot);
          return r.kind === "bot" && "bot" in choice && !partyOn ? [[i, choice.bot]] : [];
        }),
      ),
    });
    if ("error" in made) {
      error = made.error;
      busy = false;
      return;
    }
    const id = made.id;
    await goto(`/play/${id}`);
  }
</script>

{#if picking >= 0 && rows[picking]}
  <section class="theme-table table-panel mx-auto max-w-2xl space-y-4 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t("table.botsTitle")}
      onBack={() => history.back()}
      backLabel={t("chinchon.title")}
    />
    <SeatBotGrid
      {groups}
      value={rows[picking].bot}
      onPick={(v) => {
        rows[picking].bot = v;
        history.back();
      }}
    />
  </section>
{:else}
  <section class="theme-table table-panel mx-auto max-w-2xl space-y-6 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t("chinchon.title")}
      intro={t("chinchon.intro")}
      back="/chinchon"
      backLabel={t("chinchon.title")}
    >
      {#snippet aside()}
        <a class="btn" href="/chinchon/rules">{t("chinchon.rules")}</a>
      {/snippet}
    </PageHeader>

    <fieldset class="space-y-2">
      <legend class="mb-2 text-sm font-semibold">{t("chinchon.seats")}</legend>
      {#each rows as row, i (i)}
        <div class="flex flex-wrap items-center gap-2" data-testid="seat-row-{i}">
          <span class="w-20 text-sm font-semibold">
            {i === 0 ? t("chinchon.you") : t("chinchon.seat", { n: i + 1 })}
          </span>
          {#if i > 0}
            <select class="input w-28" bind:value={row.kind} aria-label={t("chinchon.seats")}>
              <option value="human">{t("chinchon.human")}</option>
              <option value="bot">{t("chinchon.bot")}</option>
            </select>
          {/if}
          {#if row.kind === "human"}
            <input
              class="input max-w-40 flex-1"
              maxlength="40"
              bind:value={row.name}
              placeholder={t("chinchon.human")}
            />
          {:else}
            <SeatBots
              value={row.bot}
              levels={LEVELS}
              {groups}
              label={botName}
              onPick={(v) => (row.bot = v)}
              onMore={() => goto(`?bots=${i}`)}
            />
          {/if}
          {#if i > 1}
            <button
              type="button"
              class="btn min-h-9 px-2"
              aria-label={t("chinchon.removeSeat", { n: i + 1 })}
              onclick={() => rows.splice(i, 1)}>✕</button
            >
          {/if}
        </div>
      {/each}
      {#if rows.length < MAX}
        <button type="button" class="btn min-h-9" onclick={add}>+ {t("chinchon.addSeat")}</button>
      {/if}
    </fieldset>

    <fieldset>
      <legend class="mb-2 text-sm font-semibold">{t("chinchon.deck")}</legend>
      <div class="grid grid-cols-3 gap-2">
        {#each DECKS as d (d)}
          <label
            class="flex cursor-pointer flex-col rounded-xl border-2 p-3 transition {deck === d
              ? 'border-amber-300 bg-amber-300/15'
              : 'border-amber-100/15 hover:border-amber-100/40'}"
          >
            <input class="sr-only" type="radio" name="deck" value={d} bind:group={deck} />
            <span class="text-lg leading-tight font-black">{t(`chinchon.deck.${d}`)}</span>
            <span class="mt-1 text-xs text-amber-100/70">{t(`chinchon.deckHint.${d}`)}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend class="mb-2 text-sm font-semibold">{t("chinchon.limit")}</legend>
      <div class="flex gap-2">
        {#each LIMITS as n (n)}
          <label class="btn min-h-10 cursor-pointer {limit === n ? 'btn-primary' : ''}">
            <input class="sr-only" type="radio" name="limit" value={n} bind:group={limit} />
            {t("chinchon.points", { n })}
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset class="space-y-1 text-sm">
      <legend class="mb-1 font-semibold">{t("chinchon.options")}</legend>
      <label class="flex min-h-10 items-center gap-2">
        <input type="checkbox" bind:checked={menosDiez} />
        {t("chinchon.menosDiez")}
      </label>
      <label class="flex min-h-10 items-center gap-2">
        <input type="checkbox" bind:checked={reenganche} />
        {t("chinchon.reenganche")}
      </label>
      <label class="flex min-h-10 items-center gap-2">
        <input type="checkbox" bind:checked={assisted} />
        {t("table.assisted")}
      </label>
    </fieldset>

    <PartySetup bind:value={partyLevel} intro={t("chinchon.party.intro")} swapped={browserBots} />

    {#if humans.length > 1}
      <fieldset class="space-y-1 text-sm">
        <legend class="mb-1 font-semibold">{t("chinchon.where")}</legend>
        {#each ["local", "online"] as const as w (w)}
          <label class="flex min-h-10 items-center gap-2">
            <input type="radio" name="where" value={w} bind:group={where} />
            {t(`chinchon.where.${w}`)}
          </label>
        {/each}
      </fieldset>
    {/if}

    {#if error}<p class="text-sm text-red-300" role="alert">{error}</p>{/if}

    <button class="btn btn-primary w-full py-3 text-lg font-black" disabled={busy} onclick={start}>
      {t("chinchon.start")}
    </button>
  </section>
{/if}
