<script lang="ts">
  /** One number of a chart's situation, with its value beside its name. */
  let {
    name,
    value = $bindable(),
    min,
    max,
    text,
  }: { name: string; value: number; min: number; max: number; text: string } = $props();
</script>

<label class="block text-sm">
  <span class="flex justify-between gap-3">
    <span class="text-amber-100/85">{name}</span>
    <span class="font-bold whitespace-nowrap text-amber-200 tabular-nums">{text}</span>
  </span>
  <input type="range" class="h-6 w-full" {min} {max} step="1" aria-valuetext={text} bind:value />
</label>
