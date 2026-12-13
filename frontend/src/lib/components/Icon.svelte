<script lang="ts">
  import { ICONS, type IconName } from "$lib/icons";

  let { name, class: cls = "h-5 w-5" }: { name: IconName; class?: string } = $props();
</script>

<svg
  viewBox="0 0 24 24"
  class={cls}
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {@html ICONS[name]}
</svg>
