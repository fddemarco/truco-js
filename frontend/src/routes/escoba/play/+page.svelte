<script lang="ts">
  import { goto } from "$app/navigation";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import {
    FORMATS,
    LEVELS,
    TARGETS,
    type EscobaCreate,
    type EscobaFormat,
    type EscobaLevel,
  } from "$lib/escoba/types";
  import { t } from "$lib/i18n.svelte";
  import { localGamesAvailable } from "$lib/local/server";
  import { profile } from "$lib/profile.svelte";
  import { createTable } from "$lib/table/create";

  // A new escoba partida: the format, the target and who sits where (you first, bots at a
  // level each). Every human on this device: the game runs in this browser, offline.
  interface Row {
    kind: "human" | "bot";
    name: string;
    level: EscobaLevel;
  }

  let format = $state<EscobaFormat>("mano_a_mano");
  let target = $state<number>(30);
  let assisted = $state(false);
  let where = $state<"local" | "online">("local");
  let rows = $state<Row[]>(
    Array.from({ length: 4 }, (_, i) => ({
      kind: i === 0 ? "human" : "bot",
      name: i === 0 ? profile.name : "",
      level: "normal",
    })),
  );
  let busy = $state(false);
  let error = $state<string | null>(null);

  const players = $derived(FORMATS.find((f) => f.id === format)?.players ?? 2);
  const seated = $derived(rows.slice(0, players));
  const humans = $derived(seated.flatMap((r, i) => (r.kind === "human" ? [i] : [])));
  const allHere = $derived(where === "local" || humans.length === 1);
  // Partners sit across in parejas: seat 2 plays with you.
  const partner = (i: number) => format === "parejas" && i === 2;

  $effect(() => void localGamesAvailable()); // start the offline engine now

  async function start() {
    if (!humans.length) {
      error = t("escoba.needHuman");
      return;
    }
    busy = true;
    error = null;
    const body: EscobaCreate = {
      format,
      target: target as EscobaCreate["target"],
      assisted,
      seats: seated.map((r, i) =>
        r.kind === "human"
          ? { kind: "human", name: r.name, character: i === 0 ? profile.character : null }
          : { kind: "bot", level: r.level },
      ),
    };
    const made = await createTable({
      path: "/api/escoba",
      body,
      people: seated.map((r) => (r.kind === "human" ? r.name : null)),
      where,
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

<section class="theme-table table-panel mx-auto max-w-2xl space-y-6 rounded-2xl p-4 sm:p-6">
  <PageHeader
    title={t("escoba.title")}
    intro={t("escoba.intro")}
    back="/escoba"
    backLabel={t("escoba.title")}
  >
    {#snippet aside()}
      <a class="btn" href="/escoba/rules">{t("escoba.rules")}</a>
    {/snippet}
  </PageHeader>

  <fieldset>
    <legend class="mb-2 text-sm font-semibold">{t("escoba.format")}</legend>
    <div class="grid grid-cols-2 gap-2">
      {#each FORMATS as f (f.id)}
        <label
          class="flex cursor-pointer flex-col rounded-xl border-2 p-3 transition {format === f.id
            ? 'border-amber-300 bg-amber-300/15'
            : 'border-amber-100/15 hover:border-amber-100/40'}"
        >
          <input class="sr-only" type="radio" name="format" value={f.id} bind:group={format} />
          <span class="text-lg leading-tight font-black">{t(`escoba.format.${f.id}`)}</span>
          <span class="mt-1 text-xs text-amber-100/70">{t(`escoba.formatHint.${f.id}`)}</span>
        </label>
      {/each}
    </div>
  </fieldset>

  <fieldset>
    <legend class="mb-2 text-sm font-semibold">{t("escoba.target")}</legend>
    <div class="flex gap-2">
      {#each TARGETS as n (n)}
        <label class="btn min-h-10 cursor-pointer {target === n ? 'btn-primary' : ''}">
          <input class="sr-only" type="radio" name="target" value={n} bind:group={target} />
          {t("escoba.points", { n })}
        </label>
      {/each}
    </div>
    <label class="mt-2 flex min-h-10 items-center gap-2 text-sm">
      <input type="checkbox" bind:checked={assisted} />
      {t("table.assisted")}
    </label>
  </fieldset>

  <fieldset class="space-y-2">
    <legend class="mb-2 text-sm font-semibold">{t("escoba.seats")}</legend>
    {#each seated as row, i (i)}
      <div class="flex flex-wrap items-center gap-2" data-testid="seat-row-{i}">
        <span class="w-24 text-sm font-semibold">
          {i === 0 ? t("escoba.you") : t("escoba.seat", { n: i + 1 })}{#if partner(i)}
            <span class="text-xs font-normal text-amber-200"> · {t("escoba.partner")}</span>{/if}
        </span>
        {#if i > 0}
          <select class="input w-28" bind:value={row.kind} aria-label={t("escoba.seats")}>
            <option value="human">{t("escoba.human")}</option>
            <option value="bot">{t("escoba.bot")}</option>
          </select>
        {/if}
        {#if row.kind === "human"}
          <input
            class="input max-w-40 flex-1"
            maxlength="40"
            bind:value={row.name}
            placeholder={t("escoba.human")}
          />
        {:else}
          <div class="flex gap-1">
            {#each LEVELS as level (level)}
              <button
                type="button"
                class="btn min-h-9 {row.level === level ? 'btn-primary' : ''}"
                aria-pressed={row.level === level}
                onclick={() => (row.level = level)}>{t(`escoba.level.${level}`)}</button
              >
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  </fieldset>

  {#if humans.length > 1}
    <fieldset class="space-y-1 text-sm">
      <legend class="mb-1 font-semibold">{t("escoba.where")}</legend>
      {#each ["local", "online"] as const as w (w)}
        <label class="flex min-h-10 items-center gap-2">
          <input type="radio" name="where" value={w} bind:group={where} />
          {t(`escoba.where.${w}`)}
        </label>
      {/each}
    </fieldset>
  {/if}

  {#if error}<p class="text-sm text-red-300" role="alert">{error}</p>{/if}

  <button class="btn btn-primary w-full py-3 text-lg font-black" disabled={busy} onclick={start}>
    {t("escoba.start")}
  </button>
</section>
