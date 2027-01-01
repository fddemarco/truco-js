<script lang="ts">
  import Achievements from "$lib/achievements/Achievements.svelte";

  let { data } = $props();
</script>

<Achievements game={data.game} />
