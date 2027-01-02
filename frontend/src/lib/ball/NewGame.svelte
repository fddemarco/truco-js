<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import Segmented from "$lib/setup/Segmented.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import Toggle from "$lib/setup/Toggle.svelte";
  import { allowed, canDouble, CUPS, LENGTHS, SPEEDS, type Options, type Records } from "./game";
  import { recordKey } from "./game";
  import { SURPRISE_ICONS, SURPRISES } from "./party";

  // Setting up a cup game, as a floating menu over the home or the table: how many cups, how
  // fast, how long each shuffle is, whether two pairs swap at once and Party mode, with its record.
  let {
    options,
    records,
    loses = false,
    onStart,
    onClose,
  }: {
    options: Options;
    records: Records;
    /** A game is half way, and starting another one drops it. */
    loses?: boolean;
    onStart: (options: Options) => void;
    onClose: () => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  let chosen = $state<Options>({ ...options });
  const best = $derived(records[recordKey(allowed(chosen))]);
</script>

<Sheet title={t("ball.new")} icon="sliders" iconClass="text-amber-300" {onClose}>
  <div class="space-y-5 pt-1">
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("ball.cups")}</h3>
      <Segmented
        name="cups"
        label={t("ball.cups")}
        options={CUPS.map((n) => ({ value: n as number, label: String(n) }))}
        value={chosen.cups}
        onChange={(cups) => (chosen.cups = cups)}
      />
    </section>
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("ball.speed")}</h3>
      <div class="speeds">
        <Segmented
          name="speed"
          label={t("ball.speed")}
          options={SPEEDS.map((s) => ({ value: s, label: t(`ball.speed.${s}`) }))}
          value={chosen.speed}
          onChange={(speed) => (chosen.speed = speed)}
        />
      </div>
      <p class="text-sm text-amber-100/80">{t("ball.speedHint")}</p>
    </section>
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("ball.length")}</h3>
      <Segmented
        name="length"
        label={t("ball.length")}
        options={LENGTHS.map((s) => ({ value: s, label: t(`ball.length.${s}`) }))}
        value={chosen.length}
        onChange={(length) => (chosen.length = length)}
      />
    </section>
    <section
      class="flex items-center justify-between gap-4"
      class:opacity-50={!canDouble(chosen)}
      inert={!canDouble(chosen)}
    >
      <div>
        <h3 class="font-bold text-amber-100">{t("ball.double")}</h3>
        <p class="text-sm text-amber-100/80">{t("ball.doubleHint")}</p>
      </div>
      <Toggle
        label={t("ball.double")}
        on={allowed(chosen).double}
        onChange={(on) => (chosen.double = on)}
      />
    </section>
    {#if flags.party}<section
        class="space-y-3 rounded-2xl border p-3 {chosen.party
          ? 'border-amber-400 bg-amber-400/20'
          : 'border-amber-100/15 bg-black/35'}"
      >
        <div class="flex items-center justify-between gap-4">
          <div>
            <h3 class="flex items-center gap-2 font-bold text-amber-100">
              <Icon name="devil" class="h-5 w-5 text-[#ff7a59]" />{t("play.party")}
            </h3>
            <p class="text-sm text-amber-100/80">{t("ball.partyHint")}</p>
          </div>
          <Toggle
            label={t("play.party")}
            on={chosen.party}
            onChange={(on) => (chosen.party = on)}
          />
        </div>
        {#if chosen.party}
          <ul class="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {#each SURPRISES as id (id)}
              <li class="flex items-center gap-2 text-sm">
                <Icon name={SURPRISE_ICONS[id]} class="h-5 w-5 shrink-0 text-amber-300" />
                <span>
                  <span class="block leading-tight font-bold text-amber-50"
                    >{t(`ball.party.${id}`)}</span
                  >
                  <span class="block leading-tight text-amber-100/75"
                    >{t(`ball.party.${id}Hint`)}</span
                  >
                </span>
              </li>
            {/each}
          </ul>
        {/if}
      </section>{/if}
  </div>
  {#snippet footer()}
    <p class="mb-2 text-center text-sm text-amber-100/85">
      {best ? t("ball.best", { n: best }) : t("ball.noBest")}{#if loses}
        {" · "}{t("ball.loses")}{/if}
    </p>
    <button
      type="button"
      class="min-h-13 w-full rounded-2xl bg-amber-400 px-4 text-lg font-black text-amber-950 hover:bg-amber-300"
      onclick={() => onStart(allowed($state.snapshot(chosen)))}>{t("ball.play")}</button
    >
  {/snippet}
</Sheet>

<style>
  /* Four names in one bar, on a narrow phone too. */
  .speeds :global(label) {
    padding-inline: 0.25rem;
    font-size: clamp(0.75rem, 3.4vw, 0.875rem);
  }
</style>
