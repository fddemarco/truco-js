<script lang="ts">
  /**
   * A game's times, a slider each, in /dev and at the table (its panel). A change is kept in this
   * browser's draft at once. For whoever makes the app, so its words are not in the messages.
   */
  import { DEFAULT_TIMING } from "$lib/animation";
  import { setTime, TIME_RANGE, timesOf, type GameTimes } from "$lib/times.svelte";

  interface Props {
    game: string;
    times: GameTimes;
    /** The time whose event is on screen. */
    active?: string | null;
    /** Shows an event again; without it there are no buttons for that. */
    replay?: { can: (key: string) => boolean; show: (key: string) => void };
    onchange?: () => void;
  }
  let { game, times, active = null, replay, onchange }: Props = $props();
  const uid = $props.id();
  const now = $derived(timesOf(game, times));
  /** As it is seen with the speed the animations have until the player changes it. */
  const seen = (key: string) =>
    `${(now[key] / (times[key].paced ? DEFAULT_TIMING.animations : 1) / 1000).toLocaleString("es", { maximumFractionDigits: 3 })} s`;
  function set(key: string, ms: number) {
    setTime(game, key, ms, times[key].ms);
    onchange?.();
  }
</script>

<ul class="space-y-3">
  {#each Object.entries(times) as [key, time] (key)}
    <li class={["rounded-lg px-2 py-1", active === key && "ring-2 ring-amber-400"]}>
      <div class="flex items-baseline justify-between gap-3 text-sm">
        <label for="{uid}-{key}" class="font-semibold">{time.what}</label>
        <output for="{uid}-{key}" class="shrink-0 font-semibold tabular-nums">{seen(key)}</output>
      </div>
      <div class="flex items-center gap-2">
        <input
          id="{uid}-{key}"
          type="range"
          class="h-9 min-w-0 flex-1 accent-indigo-600"
          min={TIME_RANGE.min}
          max={TIME_RANGE.max}
          step={TIME_RANGE.step}
          value={now[key]}
          aria-valuetext={seen(key)}
          oninput={(e) => set(key, Number(e.currentTarget.value))}
        />
        {#if now[key] !== time.ms}
          <button
            type="button"
            class="btn px-2 text-xs"
            aria-label="{time.what}: volver al de siempre"
            onclick={() => set(key, time.ms)}>↺</button
          >
        {/if}
        {#if replay && (time.kinds?.length ?? 1)}
          <button
            type="button"
            class="btn px-2 text-xs"
            disabled={!replay.can(key)}
            aria-label="Ver {time.what}"
            onclick={() => replay.show(key)}>Ver</button
          >
        {/if}
      </div>
    </li>
  {/each}
</ul>
