<script lang="ts">
  /** The number of a critical point, the same on a chart and in the words under it. */
  let { n, class: extra = "" }: { n: number; class?: string } = $props();
</script>

<span
  class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-black text-amber-950 {extra}"
  aria-hidden="true">{n}</span
>
