<script lang="ts">
  /** A switch. */
  interface Props {
    label: string;
    on: boolean;
    onChange: (on: boolean) => void;
  }
  let { label, on, onChange }: Props = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={on}
  aria-label={label}
  class="flex h-8 w-14 shrink-0 items-center rounded-full border border-amber-100/25 p-1 transition {on
    ? 'justify-end bg-amber-400'
    : 'justify-start bg-black/45'}"
  onclick={() => onChange(!on)}
>
  <span class="h-6 w-6 rounded-full {on ? 'bg-amber-950' : 'bg-amber-50'}"></span>
</button>
