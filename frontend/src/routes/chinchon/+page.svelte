<script lang="ts">
  import { goto } from "$app/navigation";
  import { api, errorMessage, offline } from "$lib/api/client";
  import {
    DECKS,
    LEVELS,
    LIMITS,
    type ChinchonCreate,
    type ChinchonLevel,
  } from "$lib/chinchon/types";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t } from "$lib/i18n.svelte";
  import { localGamesAvailable } from "$lib/local/server";
  import { profile } from "$lib/profile.svelte";
  import { joinSeat } from "$lib/table/session.svelte";
  import { pruneGames, saveHost } from "$lib/table/storage";

  // A new chinchón partida: 2 to 4 players (you first, bots at a level each), the deck, the
  // limit and the options. Every human on this device: the game runs in this browser,
  // offline.
  interface Row {
    kind: "human" | "bot";
    name: string;
    level: ChinchonLevel;
  }

  const MAX = 4;
  let deck = $state<ChinchonCreate["deck"]>(50);
  let limit = $state<ChinchonCreate["limit"]>(100);
  let menosDiez = $state(true);
  let reenganche = $state(false);
  let where = $state<"local" | "online">("local");
  let rows = $state<Row[]>([
    { kind: "human", name: profile.name, level: "normal" },
    { kind: "bot", name: "", level: "normal" },
    { kind: "bot", name: "", level: "normal" },
  ]);
  let busy = $state(false);
  let error = $state<string | null>(null);

  const humans = $derived(rows.flatMap((r, i) => (r.kind === "human" ? [i] : [])));
  const allHere = $derived(where === "local" || humans.length === 1);

  $effect(() => void localGamesAvailable()); // start the offline engine now

  function add() {
    if (rows.length < MAX) rows.push({ kind: "bot", name: "", level: "normal" });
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
      seats: rows.map((r, i) =>
        r.kind === "human"
          ? { kind: "human", name: r.name, character: i === 0 ? profile.character : null }
          : { kind: "bot", level: r.level },
      ),
    };
    let created = null;
    if (allHere && (await localGamesAvailable())) {
      created = await api.POST("/api/chinchon", { body, ...offline }).catch(() => null);
      if (created?.error) created = null;
    }
    created ??= await api.POST("/api/chinchon", { body }).catch(() => null);
    if (!created || created.error || !created.data) {
      error = created ? errorMessage(created.error) : t("play.noServer");
      busy = false;
      return;
    }
    const id = created.data.id;
    pruneGames();
    saveHost(id, created.data.host_token);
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

<section class="theme-table table-panel mx-auto max-w-2xl space-y-6 rounded-2xl p-4 sm:p-6">
  <PageHeader
    title={t("chinchon.title")}
    intro={t("chinchon.intro")}
    back="/"
    backLabel={t("hub.back")}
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
          <div class="flex gap-1">
            {#each LEVELS as level (level)}
              <button
                type="button"
                class="btn min-h-9 {row.level === level ? 'btn-primary' : ''}"
                aria-pressed={row.level === level}
                onclick={() => (row.level = level)}>{t(`chinchon.level.${level}`)}</button
              >
            {/each}
          </div>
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
  </fieldset>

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
