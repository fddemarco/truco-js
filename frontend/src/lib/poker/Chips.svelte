<script lang="ts">
  import { chips } from "./text";

  // An amount of chips: a chip and the number.
  let { n, class: cls = "" }: { n: number; class?: string } = $props();
</script>

<span class="inline-flex items-center gap-1 font-bold tabular-nums {cls}">
  <svg viewBox="0 0 20 20" class="h-[1.05em] w-[1.05em] shrink-0" aria-hidden="true">
    <circle cx="10" cy="10" r="9.5" fill="#7f1d1d" />
    <circle
      cx="10"
      cy="10"
      r="8"
      fill="none"
      stroke="#fef3c7"
      stroke-width="3"
      stroke-dasharray="4.2 4.18"
    />
    <circle cx="10" cy="10" r="5.4" fill="#b91c1c" stroke="#fef3c7" stroke-width="0.8" />
  </svg>
  <span>{chips(n)}</span>
</span>
