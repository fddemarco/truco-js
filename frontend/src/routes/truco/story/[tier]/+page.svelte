<script lang="ts">
  import LeaguePage from "$lib/story/LeaguePage.svelte";

  let { data } = $props();
</script>

<!-- A league's page is another one for each league: nothing of the last stays. -->
{#key data.tier}<LeaguePage id={data.tier} />{/key}
