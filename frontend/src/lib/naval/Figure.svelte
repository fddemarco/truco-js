<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import SeaChart from "./SeaChart.svelte";
  import type { Sea } from "./show";

  // What the lessons draw: a sea, big, or small beside others as an option.
  let {
    sea,
    label,
    aimed = [],
    small = false,
  }: { sea: Sea; label: Text; aimed?: readonly number[]; small?: boolean } = $props();
</script>

<div class={small ? "w-36 sm:w-44" : "w-full max-w-80"}>
  <SeaChart {sea} label={label[i18n.locale]} {aimed} />
</div>
