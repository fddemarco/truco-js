<script lang="ts">
  import { goto } from "$app/navigation";
  import {
    LEVELS,
    MAX_PLAYERS,
    MIN_PLAYERS,
    type ChanchoCreate,
    type ChanchoLevel,
  } from "$lib/chancho/types";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t } from "$lib/i18n.svelte";
  import { localGamesAvailable } from "$lib/local/server";
  import { profile } from "$lib/profile.svelte";
  import { createTable } from "$lib/table/create";

  // A new chancho va partida: 3 to 6 players (you first, then bots of a level each, or more
  // people), eliminación and hints. One person on this device: the game runs in this browser,
  // offline. Several people race for the table, so each plays on their own device (a link).
  interface Row {
    kind: "human" | "bot";
    name: string;
    level: ChanchoLevel;
  }

  let players = $state(4);
  let eliminacion = $state(false);
  let assisted = $state(false);
  let rows = $state<Row[]>(
    Array.from({ length: MAX_PLAYERS }, (_, i) => ({
      kind: i === 0 ? "human" : "bot",
      name: i === 0 ? profile.name : "",
      level: "normal",
    })),
  );
  let busy = $state(false);
  let error = $state<string | null>(null);

  const seated = $derived(rows.slice(0, players));
  const humans = $derived(seated.filter((r) => r.kind === "human").length);
  const counts = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i);

  $effect(() => void localGamesAvailable()); // start the offline engine now

  function seatFor(r: Row, i: number): ChanchoCreate["seats"][number] {
    if (r.kind === "human")
      return {
        kind: "human",
        name: r.name || (i === 0 ? profile.name : ""),
        character: i === 0 ? profile.character : null,
      };
    return { kind: "bot", level: r.level };
  }

  async function start() {
    busy = true;
    error = null;
    const body: ChanchoCreate = { eliminacion, assisted, seats: seated.map(seatFor) };
    const made = await createTable({
      path: "/api/chancho",
      body,
      people: seated.map((r) => (r.kind === "human" ? r.name : null)),
      where: humans > 1 ? "online" : "local",
    });
    if ("error" in made) {
      error = made.error;
      busy = false;
      return;
    }
    await goto(`/play/${made.id}`);
  }
</script>

<section class="theme-table table-panel mx-auto max-w-2xl space-y-6 rounded-2xl p-4 sm:p-6">
  <PageHeader
    title={t("chancho.title")}
    intro={t("chancho.intro")}
    back="/chancho"
    backLabel={t("chancho.title")}
  >
    {#snippet aside()}
      <a class="btn" href="/chancho/rules">{t("chancho.rules")}</a>
    {/snippet}
  </PageHeader>

  <fieldset>
    <legend class="mb-2 text-sm font-semibold">{t("chancho.players")}</legend>
    <div class="flex gap-2">
      {#each counts as n (n)}
        <label class="btn min-h-10 cursor-pointer {players === n ? 'btn-primary' : ''}">
          <input class="sr-only" type="radio" name="players" value={n} bind:group={players} />
          {n}
        </label>
      {/each}
    </div>
    <label class="mt-3 flex min-h-10 items-center gap-2 text-sm">
      <input type="checkbox" bind:checked={eliminacion} />
      <span>
        {t("chancho.eliminacion")}
        <span class="block text-xs text-amber-100/60">{t("chancho.eliminacionHint")}</span>
      </span>
    </label>
    <label class="flex min-h-10 items-center gap-2 text-sm">
      <input type="checkbox" bind:checked={assisted} />
      {t("table.assisted")}
    </label>
  </fieldset>

  <fieldset class="space-y-2">
    <legend class="mb-2 text-sm font-semibold">{t("chancho.seats")}</legend>
    {#each seated as row, i (i)}
      <div class="flex flex-wrap items-center gap-2" data-testid="seat-row-{i}">
        <span class="w-24 text-sm font-semibold">
          {i === 0 ? t("chancho.you") : t("chancho.seat", { n: i + 1 })}
        </span>
        {#if i > 0}
          <select class="input w-28" bind:value={row.kind} aria-label={t("chancho.seats")}>
            <option value="human">{t("chancho.human")}</option>
            <option value="bot">{t("chancho.bot")}</option>
          </select>
        {/if}
        {#if row.kind === "human"}
          <input
            class="input max-w-40 flex-1"
            maxlength="40"
            bind:value={row.name}
            placeholder={t("chancho.human")}
          />
        {:else}
          <div class="flex flex-wrap gap-1">
            {#each LEVELS as level (level)}
              <button
                type="button"
                class="btn min-h-9 {row.level === level ? 'btn-primary' : ''}"
                aria-pressed={row.level === level}
                onclick={() => (row.level = level)}>{t(`chancho.level.${level}`)}</button
              >
            {/each}
          </div>
        {/if}
      </div>
    {/each}
    {#if humans > 1}
      <p class="text-xs text-amber-200">{t("chancho.online")}</p>
    {/if}
  </fieldset>

  {#if error}<p class="text-sm text-red-300" role="alert">{error}</p>{/if}

  <button class="btn btn-primary w-full py-3 text-lg font-black" disabled={busy} onclick={start}>
    {t("chancho.start")}
  </button>
</section>
