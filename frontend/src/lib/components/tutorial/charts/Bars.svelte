<script lang="ts" module>
  /** One bar: how long (in the chart's unit), what it says at its end, and its colour. */
  export type Bar = { value: number; text: string; color: string };
  export type BarRow = { name: string; bars: Bar[] };
</script>

<script lang="ts">
  /**
   * Horizontal bars, one row per thing compared, each with its value written at its end: what
   * used to be a table of numbers. With two bars per row, `legend` names the colours.
   */
  let {
    label,
    rows,
    max,
    legend = [],
  }: {
    label: string;
    rows: BarRow[];
    max: number;
    legend?: { name: string; color: string }[];
  } = $props();
</script>

<figure class="felt-inset space-y-3 rounded-xl p-3 sm:p-4" aria-label={label}>
  {#if legend.length}
    <figcaption class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-amber-50/90">
      {#each legend as item (item.name)}
        <span class="flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-sm" style="background: {item.color}" aria-hidden="true"
          ></span>{item.name}
        </span>
      {/each}
    </figcaption>
  {/if}
  <ul class="space-y-2.5">
    {#each rows as row (row.name)}
      <li class="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3">
        <span class="text-sm leading-tight">{row.name}</span>
        <span class="space-y-0.5">
          {#each row.bars as bar, i (i)}
            <span class="flex items-center gap-2" title="{row.name}: {bar.text}">
              <!-- The value keeps its room, so the longest bar never pushes it out. -->
              <span class="flex-1" style="max-width: calc((100% - 3.75rem) * {bar.value / max})">
                <span class="block h-3.5 min-w-0.5 rounded-r-[4px]" style="background: {bar.color}"
                ></span>
              </span>
              <span class="text-sm leading-none font-bold whitespace-nowrap tabular-nums"
                >{#if legend[i]}<span class="sr-only">{legend[i].name}: </span>{/if}{bar.text}</span
              >
            </span>
          {/each}
        </span>
      </li>
    {/each}
  </ul>
</figure>
