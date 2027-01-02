<script lang="ts" generics="T extends string | number">
  /** One choice of a few, side by side: a radio group drawn as one bar. */
  interface Props {
    name: string;
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    /** The screen's main choice: workshop, and as wide as its column. */
    large?: boolean;
  }
  let { name, label, options, value, onChange, large = false }: Props = $props();
</script>

<div
  class="flex rounded-2xl border border-amber-100/15 bg-black/35 p-1 {large ? '' : 'shrink-0'}"
  role="radiogroup"
  aria-label={label}
>
  {#each options as o (o.value)}
    <label
      class="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl px-3 text-center font-bold whitespace-nowrap transition has-focus-visible:outline-2 has-focus-visible:outline-amber-200 {large
        ? 'min-h-13 text-lg font-black'
        : 'text-sm'} {o.value === value
        ? 'bg-amber-400 text-amber-950'
        : 'text-amber-100/80 hover:text-amber-50'}"
    >
      <input
        class="sr-only"
        type="radio"
        {name}
        value={o.value}
        checked={o.value === value}
        onchange={() => onChange(o.value)}
      />
      {o.label}
    </label>
  {/each}
</div>
