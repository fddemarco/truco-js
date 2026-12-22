<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Segmented from "$lib/setup/Segmented.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import Toggle from "$lib/setup/Toggle.svelte";
  import { allowed, canDouble, CUPS, LENGTHS, SPEEDS, type Options, type Records } from "./game";
  import { recordKey } from "./game";
  import SpeedCurve from "./SpeedCurve.svelte";

  // Setting up a cup game, as a floating menu over the home or the table: how many cups, how
  // fast, how long each shuffle is and whether two pairs swap at once, with its record.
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

<Sheet title={t("bolita.new")} icon="sliders" iconClass="text-amber-300" {onClose}>
  <div class="space-y-5 pt-1">
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("bolita.cups")}</h3>
      <Segmented
        name="cups"
        label={t("bolita.cups")}
        options={CUPS.map((n) => ({ value: n as number, label: String(n) }))}
        value={chosen.cups}
        onChange={(cups) => (chosen.cups = cups)}
      />
    </section>
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("bolita.speed")}</h3>
      <div class="speeds">
        <Segmented
          name="speed"
          label={t("bolita.speed")}
          options={SPEEDS.map((s) => ({ value: s, label: t(`bolita.speed.${s}`) }))}
          value={chosen.speed}
          onChange={(speed) => (chosen.speed = speed)}
        />
      </div>
      <SpeedCurve speed={chosen.speed} />
      <p class="text-sm text-amber-100/80">{t("bolita.speedHint")}</p>
    </section>
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("bolita.length")}</h3>
      <Segmented
        name="length"
        label={t("bolita.length")}
        options={LENGTHS.map((s) => ({ value: s, label: t(`bolita.length.${s}`) }))}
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
        <h3 class="font-bold text-amber-100">{t("bolita.double")}</h3>
        <p class="text-sm text-amber-100/80">{t("bolita.doubleHint")}</p>
      </div>
      <Toggle
        label={t("bolita.double")}
        on={allowed(chosen).double}
        onChange={(on) => (chosen.double = on)}
      />
    </section>
  </div>
  {#snippet footer()}
    <p class="mb-2 text-center text-sm text-amber-100/85">
      {best ? t("bolita.best", { n: best }) : t("bolita.noBest")}{#if loses}
        {" · "}{t("bolita.loses")}{/if}
    </p>
    <button
      type="button"
      class="min-h-13 w-full rounded-2xl bg-amber-400 px-4 text-lg font-black text-amber-950 hover:bg-amber-300"
      onclick={() => onStart(allowed($state.snapshot(chosen)))}>{t("bolita.play")}</button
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
