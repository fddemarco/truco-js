<script lang="ts">
  /** A row of small buttons over a chart: which canto it is about, who is mano. */
  let {
    label,
    options,
    value = $bindable(),
  }: { label: string; options: string[]; value: number } = $props();
</script>

<div class="flex flex-wrap gap-1.5" role="group" aria-label={label}>
  {#each options as option, i (option)}
    <button
      type="button"
      class="min-h-9 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-amber-300 {i ===
      value
        ? 'border-amber-300 bg-amber-300 text-amber-950'
        : 'border-amber-100/25 bg-black/25 hover:border-amber-300'}"
      aria-pressed={i === value}
      onclick={() => (value = i)}>{option}</button
    >
  {/each}
</div>
