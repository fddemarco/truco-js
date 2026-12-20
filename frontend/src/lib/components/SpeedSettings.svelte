<script lang="ts">
  import { DEFAULT_TIMING, TIMING_RANGES, timingLabel, type Timing } from "$lib/animation";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";

  /**
   * How fast the table plays out, in three named sections with a slider each, independent of
   * one another: the animations' speed, how long a canto stays on screen, and the least time a
   * seña does (see $lib/animation). The same panel in Ajustes and over the table.
   */
  const SECTIONS: { key: keyof Timing; name: string }[] = [
    { key: "animations", name: "animations" },
    { key: "cantoMs", name: "cantos" },
    { key: "senaMs", name: "senas" },
  ];
  const uid = $props.id();
  const label = (key: keyof Timing, value: number) => timingLabel(key, value, i18n.locale);
  const isDefault = $derived(
    SECTIONS.every(({ key }) => profile.timing[key] === DEFAULT_TIMING[key]),
  );
  function set(key: keyof Timing, value: number) {
    updateProfile({ timing: { ...profile.timing, [key]: value } });
  }
</script>

<div class="flex flex-col gap-3">
  {#each SECTIONS as { key, name } (key)}
    {@const range = TIMING_RANGES[key]}
    {@const value = profile.timing[key]}
    {@const id = `${uid}-${name}`}
    <section
      class="flex flex-col gap-2 rounded-xl border border-slate-200 p-3"
      aria-labelledby="{id}-title"
      data-testid="speed-{name}"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 id="{id}-title" class="font-semibold">{t(`speed.${name}` as MessageKey)}</h3>
        <output
          for={id}
          class="rounded-md bg-indigo-50 px-2 py-0.5 text-sm font-semibold text-indigo-900 tabular-nums"
          >{label(key, value)}</output
        >
      </div>
      <p class="text-xs text-slate-600">{t(`speed.${name}.hint` as MessageKey)}</p>
      <input
        {id}
        class="w-full accent-indigo-600"
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        {value}
        list="{id}-default"
        aria-labelledby="{id}-title"
        aria-valuetext={label(key, value)}
        oninput={(e) => set(key, Number(e.currentTarget.value))}
      />
      <datalist id="{id}-default"><option value={DEFAULT_TIMING[key]}></option></datalist>
      <div class="flex justify-between gap-2 text-xs text-slate-500 tabular-nums">
        <span>{label(key, range.min)}</span>
        <span>{t("speed.default", { value: label(key, DEFAULT_TIMING[key]) })}</span>
        <span>{label(key, range.max)}</span>
      </div>
    </section>
  {/each}
  <div class="flex flex-wrap items-center justify-between gap-2">
    <p class="min-w-0 flex-1 basis-60 text-xs text-slate-500">{t("speed.note")}</p>
    <button
      type="button"
      class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:border-slate-400 disabled:opacity-50"
      disabled={isDefault}
      onclick={() => updateProfile({ timing: { ...DEFAULT_TIMING } })}
    >
      {t("speed.reset")}
    </button>
  </div>
</div>
