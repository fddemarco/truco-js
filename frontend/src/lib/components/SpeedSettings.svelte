<script lang="ts">
  import { DEFAULT_TIMING, TIMING_RANGES, timingLabel, type Timing } from "$lib/animation";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";

  /**
   * How fast the table plays out, a named slider for each speed in `of`, independent of one
   * another: the animations' speed, how long a call stays on screen, and the least time a
   * signal does (see $lib/animation). Calls and signals are truco's: the settings have them apart.
   */
  let { of }: { of: (keyof Timing)[] } = $props();
  const SECTIONS: { key: keyof Timing; name: string }[] = [
    { key: "animations", name: "animations" },
    { key: "callMs", name: "calls" },
    { key: "signalMs", name: "signals" },
  ];
  const uid = $props.id();
  const label = (key: keyof Timing, value: number) => timingLabel(key, value, i18n.locale);
  function set(key: keyof Timing, value: number) {
    updateProfile({ timing: { ...profile.timing, [key]: value } });
  }
</script>

<div class="flex flex-col gap-3">
  {#each SECTIONS.filter((s) => of.includes(s.key)) as { key, name } (key)}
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
          class="rounded-md bg-indigo-50 px-2 py-0.5 text-sm font-semibold text-indigo-700 tabular-nums"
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
  {#if of.includes("animations")}<p class="text-xs text-slate-500">{t("speed.note")}</p>{/if}
</div>
